import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {addDaysISO} from '../src/date.js';
import {startTestServer} from './support/app-server.js';

function localTodayISO() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

let app;
before(async () => { app = await startTestServer(); });
after(async () => { await app.stop(); });

test('tiêu chí 1: hủy lịch trong tương lai thì được', async () => {
  const tomorrow = addDaysISO(localTodayISO(), 1);
  const created = await app.book({date: tomorrow, title: 'Họp ngày mai'});
  assert.equal(created.status, 201);

  const target = (await app.listBookings()).find((item) => item.title === 'Họp ngày mai');
  const response = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});

  assert.equal(response.status, 200);
  const saved = (await app.listBookings()).find((item) => item.id === target.id);
  assert.equal(saved.status, 'cancelled');
});

test('tiêu chí 2: hủy lịch đã bắt đầu hoặc đã qua thì bị từ chối (409), lịch vẫn "Đã đặt"', async () => {
  const yesterday = addDaysISO(localTodayISO(), -1);
  const created = await app.book({date: yesterday, title: 'Họp hôm qua'});
  assert.equal(created.status, 201);

  const target = (await app.listBookings()).find((item) => item.title === 'Họp hôm qua');
  const response = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});

  assert.equal(response.status, 409);
  assert.ok(response.body.error && response.body.error.length > 0);
  const saved = (await app.listBookings()).find((item) => item.id === target.id);
  assert.equal(saved.status, 'booked');
});

test('tiêu chí 3: "Hủy các buổi còn lại" chỉ hủy những buổi chưa bắt đầu', async () => {
  const startDate = addDaysISO(localTodayISO(), -1);
  const created = await app.book({
    roomId: 2,
    date: startDate,
    title: 'Chuỗi họp tuần',
    repeatWeekly: true,
    weeks: 3,
  });
  assert.equal(created.status, 201);

  const series = (await app.listBookings())
    .filter((item) => item.title === 'Chuỗi họp tuần')
    .sort((a, b) => a.date.localeCompare(b.date));
  assert.equal(series.length, 3);

  const [pastSession, futureSession1, futureSession2] = series;
  const response = await app.api(`/api/bookings/${pastSession.id}/cancel`, 'PATCH', {scope: 'following'});

  assert.equal(response.status, 200);
  assert.deepEqual(response.body.cancelledIds, [futureSession1.id, futureSession2.id]);

  const afterCancel = await app.listBookings();
  assert.equal(afterCancel.find((item) => item.id === pastSession.id).status, 'booked');
  assert.equal(afterCancel.find((item) => item.id === futureSession1.id).status, 'cancelled');
  assert.equal(afterCancel.find((item) => item.id === futureSession2.id).status, 'cancelled');
});
