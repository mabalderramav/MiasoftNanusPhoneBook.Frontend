import { inject, Service } from '@angular/core';
import { UserService } from '../services/user.service';
import { CreateUserRequest, UpdateUserRequest, User } from '../model/user';
import { CrudStore } from './crud.store';

/** Shared state for users. */
@Service()
export class UserStore extends CrudStore<User, CreateUserRequest, UpdateUserRequest> {
  constructor() {
    super(inject(UserService));
  }
}
