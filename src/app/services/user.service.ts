import { Service } from '@angular/core';
import { GenericService } from './generic.service';
import { CreateUserRequest, UpdateUserRequest, User } from '../model/user';
import { environment } from '../../environments/environment';

/** CRUD operations for users (`/api/v1/users`). Create and update use different bodies. */
@Service()
export class UserService extends GenericService<User, CreateUserRequest, UpdateUserRequest> {
  protected override url = `${environment.HOST}/api/v1/users`;

  /** Changes a user's password (`PUT /api/v1/users/{id}/password`). */
  changePassword(id: string, password: string) {
    return this.httpClient.put<void>(`${this.url}/${id}/password`, { password });
  }
}
