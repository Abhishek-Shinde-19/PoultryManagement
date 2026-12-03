const paths = {
  sheds: '/sheds',
  batches: '/batches',
  records: '/daily-records',
  inventory: '/inventory',
  supplies: '/company-supplies',
  expenses: '/expenses',
  notifications: '/notifications',
};

export async function loadFarmSection(api, section, rangeDays, signal, search = '') {
  const get = async (path, params) => (await api.get(path, { params, signal })).data;
  if (section === 'stock-ledger') {
    return { data: await get('/inventory/transactions', new URLSearchParams(search)) };
  }
  if (section === 'dashboard') {
    const to = new Date();
    const from = new Date(to.getTime() - rangeDays * 86_400_000);
    const { data } = await get('/analytics/dashboard', {
      from: from.toISOString(),
      to: to.toISOString(),
    });
    return { data };
  }
  if (section === 'iot') {
    const [devices, readings, sheds] = await Promise.all([
      get('/iot/devices'),
      get('/iot/readings', { limit: 50 }),
      get('/sheds'),
    ]);
    return {
      data: { devices: devices.data, readings: readings.data, latest: readings.latest },
      shedOptions: sheds.data,
    };
  }
  const needsBatches = ['records', 'inventory', 'supplies', 'expenses'].includes(section);
  const [result, batches, sheds] = await Promise.all([
    get(paths[section]),
    needsBatches && get('/batches', { status: 'Active' }),
    section === 'batches' && get('/sheds'),
  ]);
  return {
    data: section === 'notifications' ? result : result.data,
    batchOptions: batches?.data || [],
    shedOptions: sheds?.data || [],
  };
}
