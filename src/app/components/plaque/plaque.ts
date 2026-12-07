import { Component, OnInit, Injector, ViewChild, afterNextRender, ChangeDetectionStrategy } from '@angular/core';
import { Location, DatePipe, DecimalPipe, formatDate } from '@angular/common';
import { ActivatedRoute, RouterLink, Router } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Subscription, timeout } from 'rxjs';
import { PlaqueService } from '../../services/plaque-service';
import { VisitService } from '../../services/visit-service';
import { AuthService } from '../../services/auth-service';
import { UserService } from '../../services/user-service';
import { ReportService } from '../../services/report-service';
import { LocationService } from '../../services/location-service';
import { PlaquePhotos } from '../plaque-photos/plaque-photos';
import { PlaqueRoundel } from '../plaque-roundel/plaque-roundel';
import { plaqueName, categoryLabel, plaqueColour, initials, CATEGORY_LABELS } from '../../plaque-text';
import { ConfirmService } from '../../services/confirm-service';
import { ToastService } from '../../services/toast-service';
import { Title } from '@angular/platform-browser';

/** Plaque page with details, visits, reviews, photos and reports. */
@Component({
  selector: 'app-plaque',
  imports: [ReactiveFormsModule, RouterLink, PlaquePhotos, PlaqueRoundel, DatePipe, DecimalPipe],
  templateUrl: './plaque.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './plaque.css'
})
export class Plaque implements OnInit {
  /** Photo section, opened from the visit toast. */
  @ViewChild(PlaquePhotos) photosSection?: PlaquePhotos;

  /** Plaque being shown. */
  plaque: any = null;
  /** True while the plaque loads. */
  loading: boolean = true;
  /** Error shown when the plaque cannot load or be deleted. */
  error: string = '';
  /** True when the plaque is in the user's favourites. */
  isFavourite: boolean = false;
  /** True while the favourite is being saved. */
  favouriteBusy: boolean = false;
  /** Error from the last favourite change. */
  favouriteError: string = '';

  /** ID of the plaque from the address. */
  plaqueId: string = '';
  /** Visits to the plaque, newest first. */
  visits: any[] = [];
  /** Number of visits to the plaque. */
  visitsTotal: number = 0;
  /** How many visits are listed. */
  visitsShown: number = 5;
  /** Error from loading, reviewing or deleting visits. */
  visitError: string = '';
  /** Confirmation after a review is saved or deleted. */
  visitMessage: string = '';

  /** True while a visit is being saved. */
  checkingIn: boolean = false;
  /** Error from the last check-in. */
  checkInError: string = '';
  /** Visit just saved, for the toast actions. */
  justVisitedId: string | null = null;
  /** Visit to highlight in the list. */
  highlightedVisitId: string | null = null;

  /** Three ratings and a note for a visit. */
  reviewForm: FormGroup;
  /** Visit being reviewed, or null. */
  reviewingVisitId: string | null = null;
  /** True while a review is being saved. */
  saving: boolean = false;

  /** True while the report form is open. */
  showReportForm: boolean = false;
  /** Problem type and message for a report. */
  reportForm: FormGroup;
  /** Error from the last report. */
  reportError: string = '';
  /** True while a report is being sent. */
  reportSending: boolean = false;

  // worked out straight away when location is already allowed, otherwise when the user asks
  /** What the walking time panel shows. */
  walkStatus: 'hidden' | 'offer' | 'locating' | 'known' | 'problem' = 'hidden';
  /** Why the walking time could not be shown. */
  walkProblem: string = '';
  /** Request for the user's position. */
  walkRequest?: Subscription;
  /** Walking time to the plaque in minutes. */
  walkMinutes: number | null = null;
  /** Distance to the plaque in kilometres. */
  walkKm: string = '';
  /** Arrival time if the user sets off now. */
  arriveAt: Date | null = null;

  /** Rating categories with full and short labels. */
  ratingFields = [
    { key: 'history', label: 'Historical interest', short: 'Interest' },
    { key: 'condition', label: 'Condition', short: 'Condition' },
    { key: 'accessibility', label: 'Accessibility', short: 'Access' }
  ];
  /** Star values from one to five. */
  stars = [1, 2, 3, 4, 5];

  /** Kinds of problem a user can report. */
  reportTypes = [
    { value: 'missing', label: 'The plaque is missing' },
    { value: 'damaged', label: 'The plaque is damaged' },
    { value: 'wrong_info', label: 'The information is wrong' },
    { value: 'other', label: 'Something else' }
  ];

  /**
   * Builds the review and report forms.
   * @param authService Decides what the user can do on the page.
   */
  constructor(private route: ActivatedRoute,
              private plaqueService: PlaqueService,
              private location: Location,
              private visitService: VisitService,
              public authService: AuthService,
              private formBuilder: FormBuilder,
              private userService: UserService,
              private reportService: ReportService,
              private locationService: LocationService,
              private router: Router,
              private injector: Injector,
              private titleService: Title,
              private confirmService: ConfirmService,
              private toastService: ToastService) {
    this.reviewForm = this.formBuilder.group({
      history: [null, Validators.required],
      condition: [null, Validators.required],
      accessibility: [null, Validators.required],
      note: ['', Validators.maxLength(500)]
    });

    this.reportForm = this.formBuilder.group({
      type: ['', Validators.required],
      message: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(500)]]
    });
  }

  /** Loads the plaque whenever the ID in the address changes. */
  ngOnInit() {
    this.route.paramMap.subscribe(params => {
      this.plaqueId = params.get('id')!;
      this.loadPlaque();
    });
  }

  /** Resets the page, then loads the plaque, walk time and visits. */
  loadPlaque() {
    this.plaque = null;
    this.loading = true;
    this.error = '';
    this.isFavourite = false;
    this.visits = [];
    this.visitsTotal = 0;
    this.visitsShown = 5;
    this.justVisitedId = null;
    this.highlightedVisitId = null;
    this.reviewingVisitId = null;
    this.checkInError = '';
    this.visitMessage = '';
    this.visitError = '';
    this.showReportForm = false;
    this.reportError = '';
    this.walkRequest?.unsubscribe();
    this.walkStatus = 'hidden';
    this.walkMinutes = null;

    if (this.authService.isLoggedIn()) {
      this.checkFavourite();
    }
    this.plaqueService.getPlaque(this.plaqueId).subscribe({
      next: (response) => {
        this.plaque = response;
        this.loading = false;
        this.titleService.setTitle(response.title + ' | Blue Plaques Explorer');
        this.openVisitFromLink();
        this.loadWalkTime();
      },
      error: (err) => {
        this.error = err.status === 404 ? 'Plaque not found.' : 'Could not load this plaque.';
        this.loading = false;
      }
    });
    this.loadVisits(true);
  }

  /** Returns to the previous page. */
  goBack() {
    this.location.back();
  }

  /** Name to show for the plaque. */
  name(): string { return plaqueName(this.plaque); }
  /** Readable category of the plaque. */
  category(): string { return categoryLabel(this.plaque); }
  /** CSS colour of the plaque. */
  colour(): string { return plaqueColour(this.plaque); }
  /** Two-letter initials for an avatar. */
  initials(name: string): string { return initials(name); }

  /** Person's years and roles on one line. */
  personLine(person: any): string {
    const years = person.born && person.died ? `${person.born}–${person.died}` : '';
    const roles = (person.roles || []).map((role: string) => CATEGORY_LABELS[role] || role);
    return [years, ...roles].filter(part => part).join(' · ');
  }

  /** Scrolls to the visits and focuses their heading. */
  scrollToNotes() {
    const heading = document.getElementById('visits-heading');
    heading?.scrollIntoView({ behavior: 'smooth' });
    heading?.focus({ preventScroll: true });
  }

  /** Colour as a label, such as "Blue plaque". */
  colourName(): string {
    const colour: string = this.plaque.colour || '';
    return colour ? colour.charAt(0).toUpperCase() + colour.slice(1) + ' plaque' : 'Plaque';
  }

  /** Shows the walking time if location is allowed, else a button. */
  async loadWalkTime() {
    if (!this.plaque?.location?.coordinates) { return; }
    if (await this.locationService.permission() === 'granted') {
      this.findWalkTime(false);
    } else {
      this.walkStatus = 'offer';
    }
  }

  /** Finds the walking time when the user asks. */
  seeWalkTime() {
    this.walkStatus = 'locating';
    this.findWalkTime(true);
  }

  /** Works out walking time and arrival from the user's position. */
  private findWalkTime(asked: boolean) {
    const [lng, lat] = this.plaque.location.coordinates;
    this.walkRequest?.unsubscribe();
    // the browser's own timeout only starts once the user answers its prompt
    this.walkRequest = this.locationService.locate({ timeout: 15000, maximumAge: 300000 }).pipe(timeout(30000)).subscribe({
      next: (position) => {
        const metres = this.distance(position.coords.latitude, position.coords.longitude, lat, lng);
        this.walkMinutes = Math.max(1, Math.ceil(metres / 80));
        this.walkKm = (metres / 1000).toFixed(1);
        this.arriveAt = new Date(Date.now() + this.walkMinutes * 60000);
        this.walkStatus = 'known';
        if (asked) { this.focusWalkResult(); }
      },
      error: (problem) => {
        if (!asked) {
          this.walkStatus = 'offer';
          return;
        }
        this.walkProblem = problem === 'denied'
          ? "Location is turned off for this site, so the walking time can't be shown."
          : "Your location isn't available right now, so the walking time can't be shown.";
        this.walkStatus = 'problem';
        this.focusWalkResult();
      }
    });
  }

  // the button that was pressed has gone, so focus what replaced it
  /** Moves focus to the walking time result. */
  private focusWalkResult() {
    afterNextRender(() => {
      if (document.activeElement !== document.body) { return; }
      [...document.querySelectorAll<HTMLElement>('.walk-result')].find(result => result.offsetParent)?.focus();
    }, { injector: this.injector });
  }

  /** Straight-line distance in metres between two points. */
  private distance(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const toRad = (degrees: number) => degrees * Math.PI / 180;
    const a = Math.sin(toRad(lat2 - lat1) / 2) ** 2 +
              Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(toRad(lng2 - lng1) / 2) ** 2;
    return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  // ---------- visits ----------

  /** Loads the visits, opening a linked one if asked. */
  loadVisits(openFromLink: boolean = false) {
    this.visitService.getVisits(this.plaqueId).subscribe({
      next: (response) => {
        this.visits = response.visits;
        this.visitsTotal = response.total;
        if (openFromLink) {
          this.openVisitFromLink();
        }
      },
      error: (err) => {
        if (err.status !== 404) {
          this.visitError = 'Could not load the visits. Please try again later.';
        }
      }
    });
  }

  /** Shows and highlights the visit named in the address. */
  openVisitFromLink() {
    const visitId = this.route.snapshot.queryParamMap.get('visit');
    if (!visitId || !this.plaque) { return; }
    const index = this.visits.findIndex(v => v._id === visitId);
    if (index === -1) { return; }

    this.visitsShown = Math.max(this.visitsShown, index + 1);
    this.highlightedVisitId = visitId;
    if (this.route.snapshot.queryParamMap.get('review') === '1' && this.isMine(this.visits[index])) {
      this.startReview(this.visits[index]);
    } else {
      this.scrollToVisit(visitId);
    }
  }

  /** Visits currently listed. */
  visibleVisits(): any[] {
    return this.visits.slice(0, this.visitsShown);
  }

  /** Number of visits with a review. */
  reviewCount(): number {
    return this.visits.filter(v => v.ratings).length;
  }

  /** Average overall rating, or null when unreviewed. */
  averageRating(): number | null {
    const reviewed = this.visits.filter(v => v.ratings);
    if (reviewed.length === 0) { return null; }
    return reviewed.reduce((sum, v) => sum + v.overall, 0) / reviewed.length;
  }

  // average of one rating (history, condition or accessibility) across all reviews
  /** Average of one rating across all reviews. */
  fieldAverage(key: string): number {
    const reviewed = this.visits.filter(v => v.ratings);
    return reviewed.reduce((sum, v) => sum + v.ratings[key], 0) / reviewed.length;
  }

  /** Today's date as yyyy-MM-dd. */
  today(): string {
    return formatDate(new Date(), 'yyyy-MM-dd', 'en-US');
  }

  /** True when the user has already visited today. */
  visitedToday(): boolean {
    return this.visits.some(v => this.isMine(v) && v.date === this.today());
  }

  /** Saves a visit, then shows a toast. */
  checkIn() {
    this.checkingIn = true;
    this.checkInError = '';
    this.visitMessage = '';
    this.visitService.checkIn(this.plaqueId).subscribe({
      next: (response) => {
        this.checkingIn = false;
        this.justVisitedId = response._id;
        this.toastService.show({ text: 'Visit saved:', actions: [
          { label: 'rate it', run: () => this.reviewNewVisit() },
          { label: 'add a photo', run: () => this.goToPhotos() }
        ] });
        this.loadVisits();
      },
      error: (err) => {
        this.checkInError = err.error?.error || 'Could not save your visit.';
        this.checkingIn = false;
      }
    });
  }

  /** Opens the review form for the visit just saved. */
  reviewNewVisit() {
    const visit = this.visits.find(v => v._id === this.justVisitedId);
    this.justVisitedId = null;
    if (visit) {
      this.startReview(visit);
    }
  }

  /** Scrolls to the photos and opens the upload form. */
  goToPhotos() {
    this.justVisitedId = null;
    document.getElementById('photos-heading')?.scrollIntoView({ behavior: 'smooth' });
    this.photosSection?.openUpload();
  }

  /** Opens the review form, filled with any earlier review. */
  startReview(visit: any) {
    this.reviewingVisitId = visit._id;
    this.visitMessage = '';
    this.visitError = '';
    this.reviewForm.reset({
      history: visit.ratings?.history ?? null,
      condition: visit.ratings?.condition ?? null,
      accessibility: visit.ratings?.accessibility ?? null,
      note: visit.note || ''
    });
    this.scrollToVisit(visit._id);
  }

  /** Closes the review form. */
  cancelReview() {
    this.reviewingVisitId = null;
  }

  /** Saves the review, then reloads the visits. */
  onSubmitReview() {
    if (this.reviewForm.invalid) {
      this.reviewForm.markAllAsTouched();
      return;
    }
    this.saving = true;
    this.visitError = '';
    const visitId = this.reviewingVisitId!;
    this.visitService.saveReview(this.plaqueId, visitId, this.reviewForm.value).subscribe({
      next: () => {
        this.saving = false;
        this.reviewingVisitId = null;
        this.highlightedVisitId = visitId;
        this.visitMessage = 'Thanks! Your review is saved.';
        this.loadVisits();
      },
      error: (err) => {
        this.visitError = err.error?.error || 'Could not save your review.';
        this.saving = false;
      }
    });
  }

  /** Deletes a visit after the user confirms. */
  deleteVisit(visit: any) {
    this.confirmService.ask({
      title: visit.ratings ? 'Delete this visit and its review?' : 'Delete this visit?',
      message: 'It will be removed from this plaque and from your profile.',
      confirmText: 'Delete visit'
    }).subscribe(yes => {
      if (!yes) { return; }
      this.visitError = '';
      this.visitService.deleteVisit(this.plaqueId, visit._id).subscribe({
        next: () => {
          this.visitMessage = 'Visit deleted.';
          if (this.reviewingVisitId === visit._id) { this.reviewingVisitId = null; }
          if (this.justVisitedId === visit._id) { this.justVisitedId = null; }
          this.loadVisits();
        },
        error: (err) => this.visitError = err.error?.error || 'Could not delete the visit.'
      });
    });
  }

  /** True when the visit belongs to the user. */
  isMine(visit: any): boolean {
    return visit.username === this.authService.getUsername();
  }

  /** True for the visitor or an admin. */
  canDelete(visit: any): boolean {
    return this.isMine(visit) || this.authService.isAdmin();
  }

  /** True when a touched review field is invalid. */
  isInvalid(field: string): boolean {
    const control = this.reviewForm.get(field)!;
    return control.invalid && control.touched;
  }

  /** Scrolls a visit into view after the next render. */
  scrollToVisit(visitId: string) {
    afterNextRender(() => {
      document.getElementById('visit-' + visitId)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, { injector: this.injector });
  }

  // ---------- favourites ----------

  /** Checks whether the plaque is in the favourites. */
  checkFavourite() {
    this.userService.getMe().subscribe({
      next: (user) => this.isFavourite = (user.favourites || []).includes(this.plaqueId),
      error: () => this.isFavourite = false
    });
  }

  /** Adds or removes the favourite; undoes it on failure. */
  toggleFavourite() {
    const wasFavourite = this.isFavourite;
    this.isFavourite = !wasFavourite;
    this.favouriteBusy = true;
    this.favouriteError = '';
    const request = wasFavourite
      ? this.userService.removeFavourite(this.plaqueId)
      : this.userService.addFavourite(this.plaqueId);

    request.subscribe({
      next: () => {
        this.favouriteBusy = false;
        if (!wasFavourite) { this.toastService.show({ text: 'Saved to your favourites' }); }
      },
      error: (err) => {
        this.isFavourite = wasFavourite;
        this.favouriteError = err.error?.error || 'Could not update your favourites.';
        this.favouriteBusy = false;
      }
    });
  }

  // ---------- reports ----------

  /** Opens or closes the report form. */
  toggleReportForm() {
    this.showReportForm = !this.showReportForm;
    this.reportError = '';
  }

  /** Sends the report, then shows a toast. */
  onSubmitReport() {
    if (this.reportForm.invalid) {
      this.reportForm.markAllAsTouched();
      return;
    }
    this.reportSending = true;
    this.reportError = '';
    const { type, message } = this.reportForm.value;

    this.reportService.reportProblem(this.plaqueId, type, message.trim()).subscribe({
      next: (response) => {
        this.toastService.show({ text: response.message ? 'Report sent. ' + response.message : 'Report sent' });
        this.showReportForm = false;
        this.reportForm.reset({ type: '', message: '' });
        this.reportSending = false;
      },
      error: (err) => {
        this.reportError = err.error?.error || 'Could not send your report.';
        this.reportSending = false;
      }
    });
  }

  /** True when a touched report field is invalid. */
  isReportInvalid(field: string): boolean {
    const control = this.reportForm.get(field)!;
    return control.invalid && control.touched;
  }

  // ---------- admin ----------

  /** Deletes the plaque after the admin confirms. */
  deletePlaque() {
    this.confirmService.ask({
      title: 'Delete this plaque?',
      message: 'This also removes its visits, photos, reports and favourites. It cannot be undone.',
      confirmText: 'Delete plaque'
    }).subscribe(yes => {
      if (!yes) { return; }
      this.plaqueService.deletePlaque(this.plaqueId).subscribe({
        next: () => this.router.navigate(['/plaques']),
        error: (err) => this.error = err.error?.error || 'Could not delete the plaque.'
      });
    });
  }
}
