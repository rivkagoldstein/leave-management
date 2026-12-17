import { Directive, input } from '@angular/core';

/**
 * Gives `*matCellDef` rows a real type instead of `any`:
 * `<td mat-cell *matCellDef="let row; rowsOf: rows()">`.
 */
@Directive({
  selector: '[matCellDefRowsOf]',
  standalone: true
})
export class TypedCellDefDirective<T> {
  readonly matCellDefRowsOf = input.required<readonly T[]>();

  static ngTemplateContextGuard<T>(_dir: TypedCellDefDirective<T>, context: unknown): context is { $implicit: T } {
    return true;
  }
}
