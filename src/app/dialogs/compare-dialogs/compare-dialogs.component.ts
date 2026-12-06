import {Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges, ChangeDetectionStrategy} from '@angular/core';

@Component({
  selector: 'app-compare-dialogs',
  standalone: false,
  styleUrl: './compare-dialogs.component.scss',
  templateUrl: './compare-dialogs.component.html',
  changeDetection: ChangeDetectionStrategy.Eager
})
export class CompareDialogsComponent {
  count = 0;

increment() {
  this.count++;
}
@Input() 
public show = false;
@Output() 
public showChange = new EventEmitter<boolean>();

public close() {
  this.show = false;
  this.showChange.emit(this.show);
}

}
