// Drops empty filter values so they are not sent as ?class=&status=
export const cleanParams = (params = {}) =>
  Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== '' && value !== undefined && value !== null && value !== false)
  );
