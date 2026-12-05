import { UpperCasePipe } from '@angular/common';
import {
  Component,
  signal,
  computed,
  inject,
  Renderer2,
  effect,
  OnInit,
  OnDestroy,
  DOCUMENT,
} from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { FooterComponent } from '../../shared/components/footer-component/footer.component';
import { SidebarComponent } from '../../shared/components/sidebar-component/sidebar.component';
import { HeaderComponent } from '../../shared/components/header-component/header.component';
import { NavigationService } from '../../shared/services/navigation.service';

@Component({
  imports: [
    RouterOutlet,
    FooterComponent,
    SidebarComponent,
    HeaderComponent

  ],
  templateUrl: './layout-home.component.html',
})
export class LayoutHomeComponent implements OnInit, OnDestroy {
  
  navigationService = inject(NavigationService)
  private renderer = inject(Renderer2);
  
  //propiedades para el efecto torch
  private document: Document = inject(DOCUMENT);
  private rafId: number | null = null;
  private isActive = false;

  constructor() {
    effect(() => {
      const isOpen = this.sidebarOpen();
      if (isOpen) {
        this.renderer.addClass(document.body, 'sidebar-open');
      } else {
        this.renderer.removeClass(document.body, 'sidebar-open')
      }
    })
  }

  sidebarOpen = signal(false);
  sidebarManuallyClosed = signal<boolean>(true);
  routes = this.navigationService.routes;


  readonly brackPointlg = 1024; // Tailwind lg

  ngOnInit() {
    this.syncSidebarWithScreen();
    window.addEventListener('resize', this.syncSidebarWithScreen);

    // efect torch
    // Escuchamos en el documento porque las capas son fixed
    this.document.addEventListener('mousemove', this.onMouseMove);// 
    this.document.addEventListener('mouseleave', this.onMouseLeave);
  }

  ngOnDestroy() {
    window.removeEventListener('resize', this.syncSidebarWithScreen);


    // efecto torch
    this.document.removeEventListener('mousemove', this.onMouseMove);
    this.document.removeEventListener('mouseleave', this.onMouseLeave);
    if (this.rafId) cancelAnimationFrame(this.rafId); // cancela la animación programada
  }

  toggleSidebar() {
    if (window.innerWidth < this.brackPointlg) {
      this.sidebarOpen.update((v) => !v);
    }
    this.sidebarManuallyClosed.set(this.sidebarOpen() === false)
  }

  // Sincronizar sidebar con el tamaño de la pantalla
  private syncSidebarWithScreen = () => {
    if (this.sidebarManuallyClosed() && (window.innerHeight < this.brackPointlg)) {
      return;
    }
    if (window.innerWidth < this.brackPointlg) {
      this.sidebarOpen.set(true);
    } else {
      this.sidebarOpen.set(false);
    }
  };




  // eventos para el efecto antorcha
  private onMouseMove = (event: MouseEvent) => {
    // Activamos la clase en la capa torch
    const torchLayer = this.document.querySelector('.ep-body__dots-torch');
    if (torchLayer && !this.isActive) {
      this.renderer.addClass(torchLayer, 'is-active');
      this.isActive = true;
    }

    // Usamos requestAnimationFrame para no saturar el render
    if (this.rafId) cancelAnimationFrame(this.rafId);

    this.rafId = requestAnimationFrame(() => {
      // Como es fixed, usamos clientX/clientY directamente
      const x = event.clientX;
      const y = event.clientY;

      // Actualizamos las variables CSS en el :root
      this.renderer.setStyle(this.document.documentElement, '--mx', `${x}px`);
      this.renderer.setStyle(this.document.documentElement, '--my', `${y}px`);
    });
  };

  private onMouseLeave = () => {
    const torchLayer = this.document.querySelector('.ep-body__dots-torch');
    if (torchLayer) {
      this.renderer.removeClass(torchLayer, 'is-active');
      this.isActive = false;
    }
  };
}
