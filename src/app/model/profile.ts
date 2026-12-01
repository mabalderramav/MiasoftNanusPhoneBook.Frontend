/** Profile returned by `GET /api/v1/profiles` (ProfileDto). */
export interface Profile {
  id: string;
  profileName: string;
  description: string | null;
}

/** Body for `POST` / `PUT /api/v1/profiles` (CreateUpdateProfileDto). */
export type ProfileRequest = Omit<Profile, 'id'>;

/** Suggested profile names (free text is still allowed). */
export const PROFILE_NAME_SUGGESTIONS = ['Admin', 'User'];
