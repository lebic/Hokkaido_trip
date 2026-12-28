import { Routes } from '@angular/router';
import { HomeComponent } from './features/home/home.component';
import { StageComponent } from './features/stage/stage.component';
import { PreparatifsComponent } from './features/preparatifs/preparatifs.component';
import { TravelsComponent } from './pages/travels/travels.component';

// `title` est une clé traduite par LocalizedTitleStrategy (voir ui-translations `titles`).
export const routes: Routes = [
	{ path: '', pathMatch: 'full', redirectTo: 'accueil' },
	{ path: 'accueil', component: HomeComponent, title: 'home' },
	{ path: 'voyages', component: TravelsComponent, title: 'voyages' },
	{ path: 'stage/:index', component: StageComponent, title: 'stage' },
	{ path: 'preparatifs', component: PreparatifsComponent, title: 'preparatifs' },

	// L'ancienne timeline est intégrée à l'accueil (liens/bookmarks préservés)
	{ path: 'itineraire', pathMatch: 'full', redirectTo: 'accueil' },

	// Anciennes pages type-silo : fusionnées dans Préparatifs (liens/bookmarks préservés)
	{ path: 'hebergements', pathMatch: 'full', redirectTo: 'preparatifs' },
	{ path: 'transports', pathMatch: 'full', redirectTo: 'preparatifs' },
	{ path: 'activites', pathMatch: 'full', redirectTo: 'preparatifs' },
	{ path: 'reservations', pathMatch: 'full', redirectTo: 'preparatifs' },

	{ path: '**', redirectTo: 'accueil' },
];
