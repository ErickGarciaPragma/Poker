import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CreateAdminUserForm } from './create-admin-user-form';

describe('CreateAdminUserForm', () => {
  let component: CreateAdminUserForm;
  let fixture: ComponentFixture<CreateAdminUserForm>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CreateAdminUserForm]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CreateAdminUserForm);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
