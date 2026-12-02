import { HttpInterceptorFn } from '@angular/common/http';

const USER_STORAGE_KEY = 'library.mockUserId';

export const mockUserInterceptor: HttpInterceptorFn = (request, next) => {
  const userId =
    typeof localStorage === 'undefined' ? null : localStorage.getItem(USER_STORAGE_KEY);
  if (!userId) {
    return next(request);
  }

  return next(
    request.clone({
      setHeaders: { 'X-User-Id': userId },
    }),
  );
};
