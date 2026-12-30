import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { FormPending, Spinner } from "@/components/ui/pending"
import { Tip } from "@/components/ui/tooltip"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 cursor-pointer items-center justify-center rounded-lg border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-all duration-150 ease-[cubic-bezier(.2,.7,.2,1)] outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 aria-busy:opacity-80 has-data-pending:pointer-events-none has-data-pending:opacity-80 has-data-pending:[&>svg:not([data-pending])]:hidden aria-busy:[&>svg:not([data-pending])]:hidden aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "btn-acc bg-primary text-primary-foreground hover:bg-[color-mix(in_oklab,var(--primary)_88%,var(--foreground))]",
        outline:
          "border-(--glass-b) bg-(--glass-2) shadow-[inset_0_1px_0_var(--glass-hi)] hover:border-foreground/20 hover:text-foreground aria-expanded:border-foreground/20 aria-expanded:text-foreground",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground",
        ghost:
          "hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50",
        destructive:
          "bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30 dark:focus-visible:ring-destructive/40",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default:
          "h-8 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        xs: "h-6 gap-1 rounded-[min(var(--radius-md),10px)] px-2 text-xs in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-7 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-[0.8rem] in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-9 gap-1.5 px-3.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        icon: "size-8",
        "icon-xs":
          "size-6 rounded-[min(var(--radius-md),10px)] in-data-[slot=button-group]:rounded-lg [&_svg:not([class*='size-'])]:size-3",
        "icon-sm":
          "size-7 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg",
        "icon-lg": "size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

/**
 * Botão de envio (`type="submit"`) mostra o spinner sozinho enquanto o formulário grava e bloqueia a tela
 * (FormPending); `autoPending={false}` desliga isso (ex.: sincronizar, que tem animação própria e não trava a tela).
 * `loading` é o mesmo estado controlado à mão, para ações fora de <form>.
 *
 * Dica (`Tip`): todo botão só de ícone (`size="icon*"`) mostra uma, com o `tooltip` ou, sem ele, o `aria-label`.
 * Em qualquer tamanho, um `title` vira a mesma dica (o do HTML não é usado). `tooltip={false}` desliga.
 */
function Button({
  className,
  variant = "default",
  size = "default",
  loading,
  autoPending = true,
  tooltip,
  title,
  children,
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants> & { loading?: boolean; autoPending?: boolean; tooltip?: React.ReactNode | false }) {
  const button = (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      aria-busy={loading || undefined}
      {...props}
      disabled={props.disabled || loading}
    >
      {loading ? <Spinner /> : props.type === "submit" && autoPending && <FormPending />}
      {children}
    </ButtonPrimitive>
  )
  const label = tooltip === false ? null : (tooltip ?? title ?? (size?.startsWith("icon") ? props["aria-label"] : null))
  return label ? <Tip label={label}>{button}</Tip> : button
}

export { Button, buttonVariants }
