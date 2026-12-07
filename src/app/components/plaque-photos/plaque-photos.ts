import { Component, Input, OnInit, OnDestroy, Injector, afterNextRender, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { Dialog } from '@angular/cdk/dialog';
import { PhotoService } from '../../services/photo-service';
import { AuthService } from '../../services/auth-service';
import { ConfirmService } from '../../services/confirm-service';
import { ToastService } from '../../services/toast-service';
import { PhotoViewer } from '../photo-viewer/photo-viewer';

/** Largest photo allowed, in bytes. */
const MAX_SIZE = 5 * 1024 * 1024;          // 5 MB limit
/** Image types that can be uploaded. */
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/** Photo gallery and upload form on a plaque's page. */
@Component({
  selector: 'app-plaque-photos',
  imports: [RouterLink, DatePipe],
  templateUrl: './plaque-photos.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './plaque-photos.css'
})
export class PlaquePhotos implements OnInit, OnDestroy {
  /** Plaque the photos belong to. */
  @Input({ required: true }) plaqueId!: string;

  /** Photos of the plaque. */
  photos: any[] = [];
  /** Photo chosen for upload. */
  selectedFile: File | null = null;
  /** Local URL previewing the chosen photo. */
  previewUrl: string | null = null;
  /** Caption typed for the upload. */
  caption: string = '';
  /** True while the photo uploads. */
  uploading: boolean = false;
  /** Error from loading, choosing, uploading or deleting. */
  error: string = '';
  /** Confirmation after a photo is deleted. */
  message: string = '';
  /** True while the upload form is open. */
  showUpload: boolean = false;

  /**
   * Gets the services for photos, dialogs and toasts.
   * @param authService Checks login, ownership and admin rights for photos.
   */
  constructor(private photoService: PhotoService,
              public authService: AuthService,
              private dialog: Dialog,
              private confirmService: ConfirmService,
              private injector: Injector,
              private toastService: ToastService) {}

  /** Loads the plaque's photos. */
  ngOnInit() {
    this.loadPhotos();
  }

  /** Frees the preview URL. */
  ngOnDestroy() {
    this.clearPreview();
  }

  /** Fetches the plaque's photos. */
  loadPhotos() {
    this.photoService.getPhotos(this.plaqueId).subscribe({
      next: (response) => this.photos = response,
      error: () => this.error = 'Could not load the photos.'
    });
  }

  /** Opens the upload form and focuses the file picker. */
  openUpload() {
    this.showUpload = true;
    afterNextRender(() => document.getElementById('photo-file')?.focus(), { injector: this.injector });
  }

  /** True when the user uploaded the photo. */
  isMine(photo: any): boolean {
    return photo.username === this.authService.getUsername();
  }

  /** Checks the chosen file type and size, then previews it. */
  onFileChosen(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    this.error = '';
    this.message = '';
    this.clearPreview();
    this.selectedFile = null;

    if (!file) { return; }
    if (!ALLOWED_TYPES.includes(file.type)) {
      this.error = 'Please choose a JPG, PNG or WEBP image.';
      input.value = '';
      return;
    }
    if (file.size > MAX_SIZE) {
      this.error = 'This photo is larger than 5 MB. Please choose a smaller one.';
      input.value = '';
      return;
    }
    this.selectedFile = file;
    this.previewUrl = URL.createObjectURL(file);
  }

  /** Uploads the photo, then shows a toast. */
  upload(fileInput: HTMLInputElement) {
    if (!this.selectedFile) { return; }
    this.uploading = true;
    this.error = '';
    this.message = '';

    this.photoService.uploadPhoto(this.plaqueId, this.selectedFile, this.caption.trim()).subscribe({
      next: (photo) => {
        this.photos = [...this.photos, photo];
        this.toastService.show({ text: 'Photo uploaded' });
        this.showUpload = false;
        fileInput.value = '';
        this.selectedFile = null;
        this.caption = '';
        this.clearPreview();
        this.uploading = false;
      },
      error: (err) => {
        this.error = err.error?.error || 'Could not upload the photo.';
        this.uploading = false;
      }
    });
  }

  /** Frees and clears the preview URL. */
  clearPreview() {
    if (this.previewUrl) {
      URL.revokeObjectURL(this.previewUrl);
      this.previewUrl = null;
    }
  }

  /** Deletes a photo after the user confirms. */
  deletePhoto(photo: any) {
    this.confirmService.ask({
      title: 'Delete this photo?',
      message: 'The photo will be removed from this plaque for everyone.',
      confirmText: 'Delete photo'
    }).subscribe(yes => {
      if (!yes) { return; }
      this.error = '';
      this.photoService.deletePhoto(this.plaqueId, photo._id).subscribe({
        next: () => {
          this.photos = this.photos.filter(p => p._id !== photo._id);
          this.message = 'Photo deleted.';
        },
        error: (err) => this.error = err.error?.error || 'Could not delete the photo.'
      });
    });
  }

  /** True for the uploader or an admin. */
  canDelete(photo: any): boolean {
    return photo.username === this.authService.getUsername() || this.authService.isAdmin();
  }

  /** Opens a photo full size in a dialog. */
  showPhoto(photo: any) {
    this.dialog.open(PhotoViewer, {
      data: photo,
      ariaModal: true,
      ariaLabel: 'Photo, full size',
      autoFocus: '#photo-close',
      maxWidth: '95vw',
      backdropClass: 'photo-backdrop'
    });
  }
}
