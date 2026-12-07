import { Component, Inject } from '@angular/core';
import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';

/** Text shown in a confirm dialog. */
export interface ConfirmOptions {
  /** Question shown as the heading. */
  title: string;
  /** Line explaining what will happen. */
  message: string;
  /** Label for the confirm button. */
  confirmText: string;
}

/** Dialog asking the user to confirm or cancel an action. */
@Component({
  selector: 'app-confirm-dialog',
  templateUrl: './confirm-dialog.html',
  styleUrl: './confirm-dialog.css'
})
export class ConfirmDialog {
  /**
   * Gets the dialog text and its reference.
   * @param data Title, message and button label to show.
   * @param dialogRef Closes the dialog with true or false.
   */
  constructor(@Inject(DIALOG_DATA) public data: ConfirmOptions,
              public dialogRef: DialogRef<boolean>) {}
}
