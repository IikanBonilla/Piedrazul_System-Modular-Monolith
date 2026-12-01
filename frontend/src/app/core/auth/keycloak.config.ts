import { environment } from '../../../environments/environment';

// En desarrollo (environment.keycloakUrl = '') usa el proxy de ng serve.
// En producción usará la URL real de Keycloak.
export const KEYCLOAK_BASE_URL = environment.keycloakUrl;
export const KEYCLOAK_REALM = 'piedrazul';
export const KEYCLOAK_CLIENT_ID = 'piedrazul-web';

export function keycloakTokenUrl(): string {
  return `${KEYCLOAK_BASE_URL}/realms/${KEYCLOAK_REALM}/protocol/openid-connect/token`;
}