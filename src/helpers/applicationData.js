import { createLookup } from './utils'
import * as localAuthoritiesModel from '../models/localAuthorities'
import * as mobilesModel from '../models/mobiles'
import * as routesModel from '../models/routes'

/**
 * Fetches all core application datasets in parallel and returns the
 * `InitializeApplicationData` reducer action payload.
 *
 * @returns {Promise<object>} Action payload for `applicationState` reducer.
 */
export async function fetchApplicationData () {
  const [localAuthorities, mobiles, routes, mobileLocations] =
    await Promise.all([
      localAuthoritiesModel.getAllLocalAuthorities(),
      mobilesModel.getAllMobiles(),
      routesModel.getAllRoutes(),
      mobilesModel.getMobileLocations()
    ])

  return {
    type: 'InitializeApplicationData',
    localAuthorities,
    localAuthorityLookup: createLookup(localAuthorities),
    mobiles,
    mobileLookup: createLookup(mobiles),
    routes,
    routeLookup: createLookup(routes),
    mobileLocations,
    mobileLocationLookup: createLookup(mobileLocations, 'mobileId')
  }
}
