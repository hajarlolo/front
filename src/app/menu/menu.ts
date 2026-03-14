import { CoreMenu } from '@core/types'

export const menu: CoreMenu[] = [
  {
    id: 'Dashboard',
    type: 'section',
    title: 'Gestion Abonnement',
    translate: 'MENU.CONFIGURATION',
    icon: 'package',
    children: [
      {
        id: 'dashboards',
        title: 'Tableau de bord',
        type: 'item',
        icon: 'grid',
        url: 'dashboards',
        translate: 'MENU.DASHBOARD',
        permissions: ['dashboard:read']
      },
      {
        id: 'clients',
        title: 'Clients',
        type: 'item',
        icon: 'users',
        url: 'clients',
        translate: 'MENU.CLIENTS',
        permissions: ['client:read']
      },
      {
        id: 'technologies',
        title: 'Services',
        type: 'item',
        icon: 'cpu',
        url: 'technologies',
        translate: 'MENU.SERVICES',
        permissions: ['technology:read']
      },
      {
        id: 'offres',
        title: 'Offres',
        type: 'item',
        icon: 'tag',
        url: 'offres',
        translate: 'MENU.OFFRES',
        permissions: ['offer:read']
      },
      {
        id: 'abonnements',
        title: 'Abonnements',
        type: 'item',
        icon: 'calendar',
        url: 'abonnements',
        translate: 'MENU.ABONNEMENTS',
        permissions: ['subscription:read']
      },
      {
        id: 'historique',
        title: 'Journal d\'Audit',
        type: 'collapsible',
        icon: 'clock',
        translate: 'MENU.AUDIT',
        permissions: ['audit:read'],
        children: [
          {
            id: 'hist-all',
            title: 'Tous les logs',
            type: 'item',
            icon: 'list',
            url: 'historique',
            translate: 'MENU.ALL_LOGS',
            exactMatch: true
          },
          {
            id: 'hist-tech',
            title: 'Services',
            type: 'item',
            icon: 'cpu',
            url: 'historique/techno',
            translate: 'MENU.SERVICES'
          },
          {
            id: 'hist-offres',
            title: 'Offres',
            type: 'item',
            icon: 'tag',
            url: 'historique/offre',
            translate: 'MENU.OFFRES'
          },
          {
            id: 'hist-clients',
            title: 'Clients',
            type: 'item',
            icon: 'users',
            url: 'historique/client',
            translate: 'MENU.CLIENTS'
          },
          {
            id: 'hist-subs',
            title: 'Abonnements',
            type: 'item',
            icon: 'calendar',
            url: 'historique/abonnement',
            translate: 'MENU.ABONNEMENTS'
          }
        ]
      },
      {
        id: 'parametres',
        title: 'Parametres',
        type: 'item',
        icon: 'settings',
        url: 'parametres',
        translate: 'MENU.PARAMETRES',
        permissions: ['user:read']
      }
    ]
  }
]