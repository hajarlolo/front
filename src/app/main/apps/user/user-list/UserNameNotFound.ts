export class UsernameNotFoundException extends Error {
    constructor(message?: string) {
      super(message);
      Object.setPrototypeOf(this, new.target.prototype);
      this.name = UsernameNotFoundException.name;
    }
  }