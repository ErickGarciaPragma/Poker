import {
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
} from '@angular/core';

@Component({
  selector: 'app-modal',
  templateUrl: './modal.html',
  styleUrls: ['./modal.scss'],
})
export class ModalComponent implements OnChanges, OnDestroy {
  @Input() open = false;
  @Input() closeOnBackdrop = true;
  @Input() closeOnEsc = true;

  @Output() openChange = new EventEmitter<boolean>();
  @Output() closed = new EventEmitter<void>();

  constructor(public el: ElementRef<HTMLElement>) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open']) {
      this.setBodyScrollLock(this.open);
    }
  }

  ngOnDestroy(): void {
    this.setBodyScrollLock(false);
  }

  close(): void {
    this.open = false;
    this.openChange.emit(false);
    this.closed.emit();
    this.setBodyScrollLock(false);
  }

  onBackdropClick(): void {
    if (this.closeOnBackdrop) this.close();
  }

  stop(event: MouseEvent): void {
    event.stopPropagation();
  }

  @HostListener('document:keydown.escape', ['$event'])
  onEsc(event: Event): void {
    if (!this.open || !this.closeOnEsc) return;
    event.preventDefault();
    this.close();
  }

  private setBodyScrollLock(lock: boolean): void {
    if (!document?.body) return;
    document.body.style.overflow = lock ? 'hidden' : '';
  }
}
