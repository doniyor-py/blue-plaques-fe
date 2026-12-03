import { Injectable } from '@angular/core';
import { Dialog } from '@angular/cdk/dialog';
import { Observable, map } from 'rxjs';
import { ConfirmDialog, ConfirmOptions } from '../components/confirm-dialog/confirm-dialog';

@Injectable({ providedIn: 'root' })
export class ConfirmService {
  constructor(private dialog: Dialog) {}

  ask(options: ConfirmOptions): Observable<boolean> {
    const dialogRef = this.dialog.open<boolean>(ConfirmDialog, {
      data: options,
      role: 'alertdialog',
      ariaModal: true,
      ariaLabelledBy: 'confirm-title',
      ariaDescribedBy: 'confirm-message',
      autoFocus: '#confirm-cancel',
      width: 'calc(100% - 2rem)',
      maxWidth: '28rem'
    });
    return dialogRef.closed.pipe(map(answer => answer === true));
  }
}
