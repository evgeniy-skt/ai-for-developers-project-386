import { Field } from '@base-ui/react/field'

const control = 'w-full rounded-lg border bg-background p-3 outline-none focus:border-ring focus:ring-3 focus:ring-ring/30 aria-invalid:border-destructive'

export function GuestFields() {
  return (
    <>
      <Field.Root name="guestName" className="space-y-2">
        <Field.Label className="block font-medium">Имя</Field.Label>
        <Field.Control className={control} aria-required />
        <Field.Error role="alert" className="text-destructive" />
      </Field.Root>
      <Field.Root name="guestEmail" className="space-y-2">
        <Field.Label className="block font-medium">Почта (необязательно)</Field.Label>
        <Field.Control inputMode="email" className={control} />
        <Field.Error role="alert" className="text-destructive" />
      </Field.Root>
      <Field.Root name="guestPhone" className="space-y-2">
        <Field.Label className="block font-medium">Телефон (необязательно)</Field.Label>
        <Field.Control type="tel" className={control} />
        <Field.Description className="text-sm text-muted-foreground">Начните с + и кода страны.</Field.Description>
        <Field.Error role="alert" className="text-destructive" />
      </Field.Root>
    </>
  )
}
