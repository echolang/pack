/*
 * The tree hash epm locks and verifies (version 2), reproduced byte for byte: pack serves it as
 * `dist.tree`, and an install fails when the two disagree. The walk and the input format follow
 * epm/src/sys/fs.eco (hash_tree, collect_files); the SHA-256 is epm's c/common.c.
 *
 * Every regular file and every symbolic link below the root, links never followed, `.git` skipped
 * at any depth, and a directory skipped when its CACHEDIR.TAG says `# echoc-build-directory` (not
 * the root). Paths are relative with `/`, sorted bytewise. Each one adds
 *   'F' path '\0' body '\n'    for a file
 *   'L' path '\0' target '\n'  for a link
 * Empty directories, modes and times are not part of it.
 */

#include <dirent.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/stat.h>
#include <unistd.h>

typedef struct {
    uint32_t state[8];
    uint64_t bitcount;
    uint8_t buffer[64];
    size_t fill;
} pack_sha256_ctx;

static uint32_t rotr(uint32_t x, uint32_t n)
{
    return (x >> n) | (x << (32 - n));
}
static void sha256_transform(pack_sha256_ctx *ctx, const uint8_t *block)
{
    static const uint32_t K[64] = {
        0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
        0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
        0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
        0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
        0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
        0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
        0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
        0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    };

    uint32_t w[64];
    uint32_t a, b, c, d, e, f, g, h;
    size_t i;

    for (i = 0; i < 16; i++) {
        w[i] = ((uint32_t)block[i * 4] << 24)
            | ((uint32_t)block[i * 4 + 1] << 16)
            | ((uint32_t)block[i * 4 + 2] << 8)
            | ((uint32_t)block[i * 4 + 3]);
    }

    for (i = 16; i < 64; i++) {
        uint32_t s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >> 3);
        uint32_t s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >> 10);
        w[i] = w[i - 16] + s0 + w[i - 7] + s1;
    }

    a = ctx->state[0];
    b = ctx->state[1];
    c = ctx->state[2];
    d = ctx->state[3];
    e = ctx->state[4];
    f = ctx->state[5];
    g = ctx->state[6];
    h = ctx->state[7];

    for (i = 0; i < 64; i++) {
        uint32_t S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        uint32_t ch = (e & f) ^ ((~e) & g);
        uint32_t t1 = h + S1 + ch + K[i] + w[i];
        uint32_t S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        uint32_t maj = (a & b) ^ (a & c) ^ (b & c);
        uint32_t t2 = S0 + maj;
        h = g;
        g = f;
        f = e;
        e = d + t1;
        d = c;
        c = b;
        b = a;
        a = t1 + t2;
    }

    ctx->state[0] += a;
    ctx->state[1] += b;
    ctx->state[2] += c;
    ctx->state[3] += d;
    ctx->state[4] += e;
    ctx->state[5] += f;
    ctx->state[6] += g;
    ctx->state[7] += h;
}

static void sha256_init(pack_sha256_ctx *ctx)
{
    ctx->state[0] = 0x6a09e667;
    ctx->state[1] = 0xbb67ae85;
    ctx->state[2] = 0x3c6ef372;
    ctx->state[3] = 0xa54ff53a;
    ctx->state[4] = 0x510e527f;
    ctx->state[5] = 0x9b05688c;
    ctx->state[6] = 0x1f83d9ab;
    ctx->state[7] = 0x5be0cd19;
    ctx->bitcount = 0;
    ctx->fill = 0;
}

static void sha256_update(pack_sha256_ctx *ctx, const uint8_t *data, uint64_t n)
{
    size_t i = 0;

    ctx->bitcount += n * 8;

    while (i < n) {
        size_t room = 64 - ctx->fill;
        size_t take = (n - i) < room ? (size_t)(n - i) : room;
        memcpy(ctx->buffer + ctx->fill, data + i, take);
        ctx->fill += take;
        i += take;

        if (ctx->fill == 64) {
            sha256_transform(ctx, ctx->buffer);
            ctx->fill = 0;
        }
    }
}

static void sha256_final(pack_sha256_ctx *ctx, uint8_t *out)
{
    uint64_t bits = ctx->bitcount;
    size_t i;

    ctx->buffer[ctx->fill++] = 0x80;

    if (ctx->fill > 56) {
        while (ctx->fill < 64) {
            ctx->buffer[ctx->fill++] = 0;
        }
        sha256_transform(ctx, ctx->buffer);
        ctx->fill = 0;
    }

    while (ctx->fill < 56) {
        ctx->buffer[ctx->fill++] = 0;
    }

    for (i = 0; i < 8; i++) {
        ctx->buffer[63 - i] = (uint8_t)(bits >> (i * 8));
    }
    sha256_transform(ctx, ctx->buffer);

    for (i = 0; i < 8; i++) {
        out[i * 4] = (uint8_t)(ctx->state[i] >> 24);
        out[i * 4 + 1] = (uint8_t)(ctx->state[i] >> 16);
        out[i * 4 + 2] = (uint8_t)(ctx->state[i] >> 8);
        out[i * 4 + 3] = (uint8_t)(ctx->state[i]);
    }
}

typedef struct {
    char **items;
    size_t count;
    size_t cap;
} paths;

static int paths_push(paths *p, const char *s)
{
    if (p->count == p->cap) {
        size_t cap = p->cap < 64 ? 64 : p->cap * 2;
        char **grown = realloc(p->items, cap * sizeof(char *));
        if (grown == NULL) {
            return -1;
        }
        p->items = grown;
        p->cap = cap;
    }
    p->items[p->count] = strdup(s);
    if (p->items[p->count] == NULL) {
        return -1;
    }
    p->count++;
    return 0;
}

static void paths_free(paths *p)
{
    for (size_t i = 0; i < p->count; i++) {
        free(p->items[i]);
    }
    free(p->items);
}

static char *join(const char *a, const char *b)
{
    size_t na = strlen(a);
    size_t nb = strlen(b);
    char *out = malloc(na + nb + 2);
    if (out == NULL) {
        return NULL;
    }
    memcpy(out, a, na);
    out[na] = '/';
    memcpy(out + na + 1, b, nb + 1);
    return out;
}

// whether echoc made this directory for its artifacts: its CACHEDIR.TAG says so
static int is_build_dir(const char *dir)
{
    char *tag = join(dir, "CACHEDIR.TAG");
    if (tag == NULL) {
        return 0;
    }
    FILE *f = fopen(tag, "rb");
    free(tag);
    if (f == NULL) {
        return 0;
    }
    char buf[4096];
    size_t n = fread(buf, 1, sizeof(buf) - 1, f);
    fclose(f);
    buf[n] = 0;
    return strstr(buf, "# echoc-build-directory") != NULL;
}

static int collect(const char *root, const char *rel, paths *into)
{
    char *here = rel[0] == 0 ? strdup(root) : join(root, rel);
    struct stat st;
    int rc = 0;

    if (here == NULL) {
        return -1;
    }

    if (lstat(here, &st) != 0) {
        free(here);
        return 0;
    }

    if (S_ISLNK(st.st_mode) || S_ISREG(st.st_mode)) {
        rc = paths_push(into, rel);
        free(here);
        return rc;
    }

    if (!S_ISDIR(st.st_mode) || (rel[0] != 0 && is_build_dir(here))) {
        free(here);
        return 0;
    }

    DIR *d = opendir(here);
    if (d == NULL) {
        free(here);
        return -1;
    }

    struct dirent *e;
    while (rc == 0 && (e = readdir(d)) != NULL) {
        if (strcmp(e->d_name, ".") == 0 || strcmp(e->d_name, "..") == 0 || strcmp(e->d_name, ".git") == 0) {
            continue;
        }
        char *child = rel[0] == 0 ? strdup(e->d_name) : join(rel, e->d_name);
        if (child == NULL) {
            rc = -1;
            break;
        }
        rc = collect(root, child, into);
        free(child);
    }

    closedir(d);
    free(here);
    return rc;
}

static int bytewise(const void *a, const void *b)
{
    return strcmp(*(char *const *)a, *(char *const *)b);
}

static int hash_file(pack_sha256_ctx *ctx, const char *path)
{
    FILE *f = fopen(path, "rb");
    if (f == NULL) {
        return 0;
    }
    uint8_t buf[65536];
    size_t n;
    while ((n = fread(buf, 1, sizeof(buf), f)) > 0) {
        sha256_update(ctx, buf, n);
    }
    int failed = ferror(f);
    fclose(f);
    return failed ? -1 : 0;
}

/*
 * Writes the tree hash of `root` as 64 lowercase hex characters and a NUL into `out` (at least 65
 * bytes). Answers 0, or -1 when the tree could not be read.
 */
int32_t pack_tree_sha256(const char *root, char *out)
{
    static const char hex[] = "0123456789abcdef";
    paths files = {0};
    pack_sha256_ctx ctx;
    uint8_t digest[32];
    int rc = 0;

    sha256_init(&ctx);

    if (collect(root, "", &files) != 0) {
        paths_free(&files);
        return -1;
    }

    qsort(files.items, files.count, sizeof(char *), bytewise);

    for (size_t i = 0; i < files.count && rc == 0; i++) {
        const char *rel = files.items[i];
        char *here = rel[0] == 0 ? strdup(root) : join(root, rel);
        struct stat st;

        if (here == NULL || lstat(here, &st) != 0) {
            free(here);
            rc = -1;
            break;
        }

        if (S_ISLNK(st.st_mode)) {
            char target[4096];
            ssize_t n = readlink(here, target, sizeof(target) - 1);
            if (n < 0) {
                n = 0;
            }
            sha256_update(&ctx, (const uint8_t *)"L", 1);
            sha256_update(&ctx, (const uint8_t *)rel, strlen(rel));
            sha256_update(&ctx, (const uint8_t *)"\0", 1);
            sha256_update(&ctx, (const uint8_t *)target, (uint64_t)n);
        } else {
            sha256_update(&ctx, (const uint8_t *)"F", 1);
            sha256_update(&ctx, (const uint8_t *)rel, strlen(rel));
            sha256_update(&ctx, (const uint8_t *)"\0", 1);
            rc = hash_file(&ctx, here);
        }

        sha256_update(&ctx, (const uint8_t *)"\n", 1);
        free(here);
    }

    paths_free(&files);

    if (rc != 0) {
        return -1;
    }

    sha256_final(&ctx, digest);
    for (int i = 0; i < 32; i++) {
        out[i * 2] = hex[digest[i] >> 4];
        out[i * 2 + 1] = hex[digest[i] & 15];
    }
    out[64] = 0;
    return 0;
}
