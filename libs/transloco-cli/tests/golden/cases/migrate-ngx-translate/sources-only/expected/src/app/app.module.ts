import { NgModule } from '@angular/core';
import { TranslocoDirective, TranslocoPipe } from '@jsverse/transloco';
import { AppComponent } from './app.component';

@NgModule({
  imports: [TranslocoDirective, TranslocoPipe],
  declarations: [AppComponent],
})
export class AppModule {}
