import { Routes } from '@angular/router';
import { HomeComponent } from './features/home/home.component';
import { StageComponent } from './features/stage/stage.component';
import { PreparatifsComponent } from './features/preparatifs/preparatifs.component';
import { TravelsComponent } from './pages/travels/travels.component';

export const routes: Routes = [
	{ path: '', pathMatch: 'full', redirectTo: 'accueil' },
	{ path: 'accueil', component: HomeComponent, title: 'Travelbook' },
	{ path: 'voyages', component: TravelsComponent, title: 'Travelbook — Voyages' },
	{ path: 'stage/:index', component: StageComponent, title: 'Étape' },
	{ path: 'preparatifs', component: PreparatifsComponent, title: 'Préparatifs' },

	// L'ancienne timeline est intégrée à l'accueil (liens/bookmarks préservés)
	{ path: 'itineraire', pathMatch: 'full', redirectTo: 'accueil' },

	// Anciennes pages type-silo : fusionnées dans Préparatifs (liens/bookmarks préservés)
	{ path: 'hebergements', pathMatch: 'full', redirectTo: 'preparatifs' },
	{ path: 'transports', pathMatch: 'full', redirectTo: 'preparatifs' },
	{ path: 'activites', pathMatch: 'full', redirectTo: 'preparatifs' },
	{ path: 'reservations', pathMatch: 'full', redirectTo: 'preparatifs' },

	{ path: '**', redirectTo: 'accueil' },
];
