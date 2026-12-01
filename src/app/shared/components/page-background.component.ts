import { Component, input } from '@angular/core';

@Component({
  selector: 'app-page-background',
  template: `
    <div class="relative -mb-16 min-h-[calc(100vh-4rem)] overflow-hidden">
      <img [src]="image()" alt="" class="absolute inset-0 h-full w-full object-cover" />
<div class="absolute inset-x-0 bottom-0 h-1/5 bg-linear-to-t from-white to-transparent"></div>
     <div class="relative"><ng-content /></div>
    </div>
  `,
})
export class PageBackgroundComponent {
  readonly image = input('images/offer_background_image2jpg.jpg');
}
