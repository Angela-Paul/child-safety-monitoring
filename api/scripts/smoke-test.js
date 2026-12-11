const API = 'http://localhost:3000';

async function call(method, path, body, token) {
  const res = await fetch(API + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
}

function show(label, r) {
  console.log(`\n${label}\n  status: ${r.status}\n  ${JSON.stringify(r.data)}`);
}

async function main() {
  const email = `parent${Date.now()}@example.com`;

  const reg = await call('POST', '/auth/register', {
    email,
    name: 'Test Parent',
    password: 'Parent123!',
  });
  show('1. Parent registers (expect 201)', { status: reg.status, data: reg.data.user });
  const parentToken = reg.data.access_token;

  const child = await call('POST', '/children', { name: 'Amani' }, parentToken);
  show('2. Parent adds a child (expect 201)', child);

  const guardian = await call(
    'POST',
    `/children/${child.data.id}/guardians`,
    { name: 'Grace Wanjiku', phone: '0712345678', relationship: 'Aunt', idLast4: '4821' },
    parentToken,
  );
  show('3. Parent approves a guardian (expect 201)', guardian);

  const code = await call(
    'POST',
    '/pickup-codes',
    { childId: child.data.id, guardianId: guardian.data.id },
    parentToken,
  );
  show('4. Parent creates a pickup code (expect 201)', code);

  const staff = await call('POST', '/auth/login', {
    email: 'staff@safechild.com',
    password: 'Staff123!',
  });
  const staffToken = staff.data.access_token;

  const wrong = code.data.code === '000000' ? '111111' : '000000';
  show(
    '5. Staff tries a WRONG code (expect 403)',
    await call('POST', '/handover/verify', { childId: child.data.id, code: wrong }, staffToken),
  );

  show(
    '6. Staff tries the RIGHT code (expect 201, release)',
    await call('POST', '/handover/verify', { childId: child.data.id, code: code.data.code }, staffToken),
  );

  show(
    '7. Staff reuses the same code (expect 403)',
    await call('POST', '/handover/verify', { childId: child.data.id, code: code.data.code }, staffToken),
  );

  const admin = await call('POST', '/auth/login', {
    email: 'admin@safechild.com',
    password: 'Admin123!',
  });
  const report = await call('GET', '/admin/handovers', null, admin.data.access_token);
  show('8. Admin handover report summary (expect 200)', {
    status: report.status,
    data: report.data.summary,
  });

  show(
    '9. A parent tries the staff route (expect 403)',
    await call('POST', '/handover/verify', { childId: child.data.id, code: '123456' }, parentToken),
  );
}

main().catch((e) => console.error('Script failed:', e.message));