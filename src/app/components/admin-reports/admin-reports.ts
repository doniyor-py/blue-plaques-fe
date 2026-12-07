import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ReportService } from '../../services/report-service';

/** Admin page listing problem reports, filtered by status. */
@Component({
  selector: 'app-admin-reports',
  imports: [DatePipe, RouterLink],
  templateUrl: './admin-reports.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './admin-reports.css'
})
export class AdminReports implements OnInit {
  /** Reports shown on the current page. */
  reports: any[] = [];
  /** Current page number. */
  page: number = 1;
  /** Number of pages for the current filter. */
  pages: number = 1;
  /** Number of reports for the current filter. */
  total: number = 0;
  /** Reports per page. */
  pageSize: number = 10;
  /** Status being shown, or '' for all. */
  statusFilter: string = 'open';
  /** True while reports are loading. */
  loading: boolean = true;
  /** Error shown when the reports cannot load. */
  loadError: string = '';
  /** Error from the last status change. */
  actionError: string = '';
  /** Confirmation after a status change. */
  message: string = '';

  /** Statuses a report can have, with their labels. */
  statuses = [
    { value: 'open', label: 'Open' },
    { value: 'in_progress', label: 'In progress' },
    { value: 'resolved', label: 'Resolved' }
  ];

  /** Readable label for each report type. */
  typeLabels: any = {
    missing: 'Missing',
    damaged: 'Damaged',
    wrong_info: 'Wrong information',
    other: 'Other'
  };

  /** Gets the report service. */
  constructor(private reportService: ReportService) {}

  /** Loads the first page of reports. */
  ngOnInit() {
    this.loadReports();
  }

  /** Fetches the current page for the current filter. */
  loadReports() {
    this.loading = true;
    this.loadError = '';
    this.reportService.getReports(this.page, this.pageSize, this.statusFilter).subscribe({
      next: (response) => {
        this.reports = response.reports;
        this.pages = response.pages;
        this.total = response.total;
        this.loading = false;
      },
      error: (err) => {
        this.loadError = err.error?.error || 'Could not load reports.';
        this.loading = false;
      }
    });
  }

  /** Shows reports with the given status from page one. */
  setFilter(status: string) {
    this.statusFilter = status;
    this.page = 1;
    this.message = '';
    this.actionError = '';
    this.loadReports();
  }

  /** Saves a new status; puts the old one back on failure. */
  changeStatus(report: any, event: Event) {
    const select = event.target as HTMLSelectElement;
    const newStatus = select.value;
    this.message = '';
    this.actionError = '';
    this.reportService.updateStatus(report._id, newStatus).subscribe({
      next: (response) => {
        this.message = response.message;
        this.loadReports();
      },
      error: (err) => {
        this.actionError = err.error?.error || 'Could not update the report.';
        select.value = report.status;
      }
    });
  }

  /** Goes back one page. */
  previousPage() {
    if (this.page > 1) { this.page--; this.loadReports(); }
  }

  /** Goes forward one page. */
  nextPage() {
    if (this.page < this.pages) { this.page++; this.loadReports(); }
  }
}
