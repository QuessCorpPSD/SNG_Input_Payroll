import { Component, Inject, InjectionToken, ViewChild } from '@angular/core';
import { MatPaginator, MatPaginatorModule } from "@angular/material/paginator";
import { MatCardModule } from "@angular/material/card";
import { MatTableModule } from "@angular/material/table";
import { MatIconModule } from "@angular/material/icon";
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatSort } from '@angular/material/sort';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatTableDataSource } from '@angular/material/table';
import { APIResponse } from '../../../Models/apiresponse';
import { EncryptionService } from '../../../Shared/encryption.service';
import { SessionStorageService } from '../../../Shared/SessionStorageService';
import { EmployeeService } from '../../../Service/CUSTOMER/employee.service';
import { IEmployeeservice } from '../../../Repository/customer/Iemployee';
export const Pay_TOKEN = new InjectionToken<IEmployeeservice>('Pay_TOKEN');


@Component({
  selector: 'app-employee-stats-details',
  standalone: true,
  imports: [MatPaginatorModule, MatCardModule, MatTableModule, MatIconModule, CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './employee-stats-details.component.html',
  styleUrl: './employee-stats-details.component.css',
  providers: [
    {
      provide: Pay_TOKEN,
      useClass: EmployeeService,
    }
  ]
})
export class EmployeeStatsDetailsComponent {
  STATSEmployeeForm!: FormGroup;
  submitted = false;
  rowData: any;
  userdetail: any;
  statstype: any;
  selectedFile: File | null = null;

  constructor(
    private dialogRef: MatDialogRef<EmployeeStatsDetailsComponent>,
    private fb: FormBuilder,
    @Inject(MAT_DIALOG_DATA) public data: any,
    @Inject(Pay_TOKEN) private service: IEmployeeservice,
    private decry: EncryptionService,
    private _sessionStoreage: SessionStorageService
  ) {
    this.rowData = data.rowData;
  }
  formatDate(date: any): string {
    if (!date) return '';

    const parts = String(date).split('-');

    if (parts.length !== 3) return '';

    // Already YYYY-MM-DD
    if (parts[0].length === 4) {
      return `${parts[0]}-${parts[1]}-${parts[2]}`;
    }

    // DD-MM-YYYY to YYYY-MM-DD
    const [day, month, year] = parts;

    return `${year}-${month}-${day}`;
  }

  ngOnInit(): void {
    const json = this._sessionStoreage.getItem('UserProfile');

    if (json) {
      this.userdetail = JSON.parse(this.decry.decrypt(json));
    }

    this.rowData = this.rowData ?? {};

    this.STATSEmployeeForm = this.fb.group({
      STATS_Type: [this.rowData?.STATS_Type ?? '', Validators.required],
      Contribution_Amount: [this.rowData?.Contribution_Amount ?? ''],
      Effective_FromDate: [this.formatDateDD(this.rowData?.Effective_FromDate)],
      Effective_ToDate: [this.formatDateDD(this.rowData?.Effective_ToDate)],
      STATS_Document_Path: [this.rowData?.STATS_Document_Path ?? '']
    });

    this.BindStatsType();

    this.STATSEmployeeForm.get('STATS_Type')?.valueChanges.subscribe(value => {
      this.setConditionalValidators(value);
    });

    // Apply validation for existing value
    this.setConditionalValidators(this.STATSEmployeeForm.get('STATS_Type')?.value);
  }

  BindStatsType() {
    this.service.GetRfundcode().subscribe({
      next: (res) => {
        this.statstype = res.Data.data;

        // Bind existing STATS Type
        this.STATSEmployeeForm.patchValue({
          STATS_Type: String(this.rowData?.STATS_Type_Id ?? '')
        });
      }
    });
  }

  isOptout = false;

  setConditionalValidators(value: any): void {

    this.isOptout = this.statstype?.find(
      (x: any) => String(x.spr_status_id) === String(value)
    )?.spr_status?.trim().toLowerCase() === 'optout';

    const controls = [
      'Contribution_Amount',
      'Effective_FromDate',
      'Effective_ToDate'
    ];

    controls.forEach(name => {
      const control = this.STATSEmployeeForm.get(name);

      if (this.isOptout) {
        control?.clearValidators();
      } else {
        control?.setValidators([Validators.required]);
      }

      control?.updateValueAndValidity();
    });
  }

  onClose(): void {
    this.dialogRef.close();
  }

  onSubmit(): void {
    this.submitted = true;

    const raw = this.STATSEmployeeForm.getRawValue();

    if (this.STATSEmployeeForm.invalid) {
      return;
    }

    const isOptout = this.statstype?.find(
      (x: any) => String(x.spr_status_id) === String(raw.STATS_Type)
    )?.spr_status?.trim().toLowerCase() === 'optout';

    if (!isOptout && !this.selectedFile && !this.rowData?.STATS_Document_Path) {
      return;
    }

    const formData = new FormData();

    formData.append('createdBy', String(this.userdetail.user_Id));
    formData.append('Employee_Id', String(this.rowData.Employee_Id ?? 0));
    formData.append('STATS_Type', String(raw.STATS_Type ?? ''));
    formData.append('Contribution_Amount', String(raw.Contribution_Amount ?? ''));
    formData.append('Effective_FromDate', this.formatDate(raw.Effective_FromDate) ?? '');
    formData.append('Effective_ToDate', this.formatDate(raw.Effective_ToDate) ?? '');

    if (this.selectedFile) {
      formData.append('file', this.selectedFile, this.selectedFile.name);
    }
    this.service.AddSTATSsave(formData).subscribe({
      next: (res: any) => {
        alert(res.Data.message);
        this.dialogRef.close();
      },
      error: (err) => console.error(err)
    });
  }

  onFileSelected(event: any) {
    const file: File = event.target.files[0];
    if (file) {
      this.selectedFile = file;
    }
  }

  allowNumbersOnly(event: any) {
    const input = event.target as HTMLInputElement;
    input.value = input.value.replace(/[^0-9.]/g, '');
    input.value = input.value.replace(/(\..*)\./g, '$1');
    this.STATSEmployeeForm.get(input.getAttribute('formControlName')!)?.setValue(input.value);
  }

  formatDateDD(date: any): string {
    if (!date) return '';

    // Remove time portion
    const value = String(date).split('T')[0];

    // YYYY-MM-DD to YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return value;
    }

    // DD-MM-YYYY to YYYY-MM-DD
    const [day, month, year] = value.split('-');

    return `${year}-${month}-${day}`;
  }


  downloadAttachment() {
    const file = this.rowData?.STATS_Document_Path;
    this.service.DownloadFileAttachment(file)
      .subscribe({
        next: (res: any) => {
          const statusCode = res?.StatusCode ?? res?.statusCode ?? res?.statuscode;
          const data = res?.Data ?? res?.data;

          if (statusCode === 200 && data) {
            const base64 = data.file ?? data.File;
            const fileName = data.fileName ?? data.FileName ?? 'download.pdf';

            if (base64) {
              this.downloadFileFromBase64(base64, fileName);
            } else {
              alert('File not found');
            }
          } else {
            console.error('Unexpected response', res);
          }
        },
        error: (error: any) => {
          console.error('Error downloading file:', error);
        }
      });
  }

  downloadFileFromBase64(base64: string, filename: string) {
    try {
      const byteChars = atob(base64.replace(/\s/g, ''));
      const bytes = new Uint8Array(byteChars.length);

      for (let i = 0; i < byteChars.length; i++) {
        bytes[i] = byteChars.charCodeAt(i);
      }

      const blob = new Blob([bytes], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (e) {
      console.error('Invalid base64 data', e);
      alert('Could not process the file');
    }
  }
}

