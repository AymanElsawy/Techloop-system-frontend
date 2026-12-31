import { HttpClient, HttpEventType, HttpResponse } from '@angular/common/http';
import { Observable, filter, map, tap } from 'rxjs';

import { ApiResponse } from '../models/api-response';

export type OnProgress = (percent: number) => void;

/** Multipart POST that reports the uploaded percentage. */
export function uploadWithProgress<T>(http: HttpClient, url: string, body: FormData, onProgress?: OnProgress): Observable<T> {
  return http.post<ApiResponse<T>>(url, body, { reportProgress: true, observe: 'events' }).pipe(
    tap((event) => {
      if (event.type === HttpEventType.UploadProgress && event.total) {
        onProgress?.(Math.round((100 * event.loaded) / event.total));
      }
    }),
    filter((event): event is HttpResponse<ApiResponse<T>> => event.type === HttpEventType.Response),
    map((event) => event.body!.data),
  );
}
