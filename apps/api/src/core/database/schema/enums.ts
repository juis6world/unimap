import { pgEnum } from 'drizzle-orm/pg-core';

export const userRoleEnum = pgEnum('user_role', ['guest', 'user', 'admin']);

export type UserRole = (typeof userRoleEnum.enumValues)[number];

export const USER_ROLES = userRoleEnum.enumValues;

export const buildingStatusEnum = pgEnum('building_status', ['draft', 'live']);

export type BuildingStatus = (typeof buildingStatusEnum.enumValues)[number];

export const BUILDING_STATUSES = buildingStatusEnum.enumValues;

/**
 * Event visibility scope:
 *  - `global`: created/published by an admin, visible to every user.
 *  - `personal`: created by a registered user, visible only to its owner.
 */
export const eventScopeEnum = pgEnum('event_scope', ['global', 'personal']);

export type EventScope = (typeof eventScopeEnum.enumValues)[number];

export const EVENT_SCOPES = eventScopeEnum.enumValues;
