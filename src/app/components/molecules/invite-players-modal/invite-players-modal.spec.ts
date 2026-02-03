import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InvitePlayersModal } from './invite-players-modal';

describe('InvitePlayersModal', () => {
  let component: InvitePlayersModal;
  let fixture: ComponentFixture<InvitePlayersModal>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InvitePlayersModal]
    })
    .compileComponents();

    fixture = TestBed.createComponent(InvitePlayersModal);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
