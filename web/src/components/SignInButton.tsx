import { GithubLogoIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { signIn } from '@/lib/auth'

export function SignInButton({ size = 'default', variant = 'outline', label = 'Sign in' }: { size?: 'sm' | 'default' | 'lg'; variant?: 'outline' | 'default'; label?: string }) {
  return (
    <Button asChild size={size} variant={variant}>
      <a
        href="/auth/github"
        onClick={(e) => {
          e.preventDefault()
          void signIn()
        }}
      >
        <GithubLogoIcon weight="fill" />
        {label}
      </a>
    </Button>
  )
}
