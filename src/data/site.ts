// Site-wide facts used by the legal pages.
// Nir's instructions: the legal notice shows the name, the postal address
// (given by Nir on 23 Nov 2026) and contact@aqforecasts.com. The address appears
// in the legal notice only.
export const site = {
  name: 'European Air Quality Forecasts',
  operator: 'Nir Levy',
  email: 'info@aqforecasts.com',          // general contact, shown across the site
  legalEmail: 'contact@aqforecasts.com',  // shown in the legal notice only
  location: 'Berlin, Germany',            // city and country only; no street address
  postalAddress: ['Mainzerstr. 35', '12053 Berlin', 'Germany'] as string[] | null,
  hostingProvider: 'GitHub Pages, operated by GitHub, Inc., San Francisco, USA' as string | null,
  // Public record: lock manifests, timestamp proofs, scores and board.json,
  // committed daily by the pipeline (public from the start of the record).
  recordsUrl: 'https://github.com/n-levy/aqforecasts-pipeline/tree/records',
  // The live test, its interval and result labels are shown only once the
  // protocol is frozen and registered. Until then the live board is descriptive.
  protocolFrozen: false,
  // Protocol version 1.0: contender, its name in the manuscript's registered protocols, and the planned start.
  // The start is the first Monday after registration.
  contender: 'PR30',
  protocolVersion: 'v1.0, frozen 18 Dec 2026',
  protocolSha256: 'e42c30ce1ad4dd735e534679863a05c1223362f04f8099347d9734d4593256a8',
  recordStart: 'Monday 21 December 2026',
  // The contender's paper (manuscript of 7 Dec 2026, r7). It is posted as version 2 of SSRN 7701024 (a revision,
  // same abstract id). Switches: preprintRevised once version 2 is live on SSRN; depositPublished once Zenodo v2.0
  // is out (the concept DOI then resolves to it).
  pr30Paper: {
    title: 'Recalibration improves CAMS-MOS air quality forecasts across Europe',
    preprintUrl: 'https://ssrn.com/abstract=7701024',
    preprintRevised: true,
    depositPublished: true,
    dataDoi: '10.5281/zenodo.23914004',          // concept DOI (latest version: v2.0 once published)
    // v2.0 version DOI: 10.5281/zenodo.25080764
    osf: ['https://osf.io/2ehj9', 'https://osf.io/zce98'],
  },
  // Version 1 of the same SSRN entry, superseded (mislabelled benchmark). Used only by the correction note.
  supersededPreprint: {
    title: 'Correcting air quality forecasts beyond a fixed station offset: the case of CAMS-MOS',
    ssrn: 'https://ssrn.com/abstract=7701024',
    version: 'version 1, 2026',
    dataDoi: '10.5281/zenodo.23977618',          // Zenodo v1.0.3 version DOI
  },
};
