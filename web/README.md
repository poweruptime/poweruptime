# poweruptime-web

### Validators

```angular2html
@Component({
    template: `
      @if (errors?.['required']) {
        <hlm-error>{{ 'form.validation.required' | transloco }}</hlm-error>
      }
      @if (errors?.['min']; as min) {
        <hlm-error>{{ 'form.validation.min' | transloco: min }}</hlm-error>
      }
      @if (errors?.['max']; as max) {
        <hlm-error>{{ 'form.validation.max' | transloco: max }}</hlm-error>
      }
      @if (errors?.['pattern']) {
        <hlm-error>{{ 'form.validation.integer' | transloco }}</hlm-error>
      }

      @if (errors?.['minlength']; as minlength) {
        <hlm-error>{{ 'form.validation.minlength' | transloco: minlength }}</hlm-error>
      }
      @if (errors?.['maxlength']; as maxlength) {
        <hlm-error>{{ 'form.validation.maxlength' | transloco: maxlength }}</hlm-error>
      }
   `,
})
```

### UI review screenshots

Captures every dashboard, table, info, edit and public page with fixed example data: desktop light and
dark, and mobile. Needs Docker and a built app (`pnpm web:build:docker` and
`./gradlew backend:bootJar -Pversion=local` in the project root).

```shell
pnpm -C web ui-review      # start the isolated stack on port 4300 and capture all pages
pnpm -C web ui-review:down # remove the stack and its data
```

Set `COMPOSE_PROJECT_NAME` and `UI_REVIEW_PORT` for all commands to run a second stack next to the first one.

The result is in `web/ui-review/output/index.html`. For each page it also lists its height in screens, how
much is cut off sideways, targets that are too small and axe findings. Add new pages in
`web/ui-review/pages.ts`.

#### Screenshots of the main README

`.github/screenshots` comes from the same stack and example data. Each image is light on the left and dark on the
right. Start with an empty stack, so that the history ends now:

```shell
pnpm -C web ui-review:down
pnpm -C web ui-review:readme
```

The list of pages is in `web/ui-review/readme.spec.ts`.
