import { CoreMenu } from '@core/types'

export const menu: CoreMenu[] = [
  {
    id: 'Dashboard',
    type: 'section',
    title: 'Gestion Abonnement',
    translate: '',
    icon: 'package',
    children: [
      {
        id: 'dashboards',
        title: 'Tableau de bord',
        type: 'item',
        icon: 'grid',
        url: 'dashboards',
        permissions: ['dashboard:read']
      },
      {
        id: 'clients',
        title: 'Clients',
        type: 'item',
        icon: 'users',
        url: 'clients',
        permissions: ['client:read']
      },
      {
        id: 'technologies',
        title: 'Technologies',
        type: 'item',
        icon: 'cpu',
        url: 'technologies',
        permissions: ['technology:read']
      },
      {
        id: 'offres',
        title: 'Offres',
        type: 'item',
        icon: 'tag',
        url: 'offres',
        permissions: ['offer:read']
      },
      {
        id: 'abonnements',
        title: 'Abonnements',
        type: 'item',
        icon: 'calendar',
        url: 'abonnements',
        permissions: ['subscription:read']
      },
      {
        id: 'historique',
        title: 'Historique',
        type: 'collapsible',
        icon: 'clock',
        permissions: ['audit:read'],
        children: [
          {
            id: 'hist-all',
            title: 'Tous les logs',
            type: 'item',
            icon: 'list',
            url: 'historique'
          },
          {
            id: 'hist-tech',
            title: 'Tech',
            type: 'item',
            icon: 'cpu',
            url: 'historique/techno'
          },
          {
            id: 'hist-offres',
            title: 'Offres',
            type: 'item',
            icon: 'tag',
            url: 'historique/offre'
          },
          {
            id: 'hist-clients',
            title: 'Clients',
            type: 'item',
            icon: 'users',
            url: 'historique/client'
          },
          {
            id: 'hist-subs',
            title: 'Abonnements',
            type: 'item',
            icon: 'calendar',
            url: 'historique/abonnement'
          }
        ]
      },
      {
        id: 'parametres',
        title: 'Parametres',
        type: 'item',
        icon: 'settings',
        url: 'parametres',
        permissions: ['user:read']
      }
    ]
  }
]