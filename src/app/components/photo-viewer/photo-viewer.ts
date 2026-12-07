import { Component, Inject } from '@angular/core';
import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';

/** Dialog showing a plaque photo at full size. */
@Component({
  selector: 'app-photo-viewer',
  templateUrl: './photo-viewer.html',
  styleUrl: './photo-viewer.css'
})
export class PhotoViewer {
  /**
   * Gets the photo to show and the dialog reference.
   * @param photo Photo to show, with its caption and uploader.
   * @param dialogRef Closes the dialog.
   */
  constructor(@Inject(DIALOG_DATA) public photo: any,
              public dialogRef: DialogRef) {}
}
