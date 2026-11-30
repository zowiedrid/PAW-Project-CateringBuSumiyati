const EventEmitter = require('events');
const fs = require('fs');
const requestLogger = require('../../../middlewares/logger');

describe('Unit Test: middlewares/logger.js', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(fs, 'appendFile').mockImplementation((path, data, cb) => {
      if (cb) cb(null);
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('memanggil next() dan mencatat log saat event finish terpicu (status 200)', () => {
    const req = {
      method: 'GET',
      originalUrl: '/api/produk',
      headers: {},
      socket: { remoteAddress: '127.0.0.1' }
    };
    const res = new EventEmitter();
    res.statusCode = 200;
    const next = vi.fn();

    requestLogger(req, res, next);
    expect(next).toHaveBeenCalledTimes(1);

    res.emit('finish');

    expect(console.log).toHaveBeenCalledTimes(1);
    expect(console.log.mock.calls[0][0]).toContain('GET /api/produk');
    expect(fs.appendFile).toHaveBeenCalledTimes(1);
    expect(fs.appendFile.mock.calls[0][1]).toContain('| `GET` | `/api/produk` | **200** |');
  });

  it('menangani status 304, status 404, header x-forwarded-for, dan sanitasi karakter pipe', () => {
    const req = {
      method: 'POST',
      url: '/api/test|pipe',
      headers: { 'x-forwarded-for': '10.0.0.5' },
      socket: {}
    };
    const res = new EventEmitter();
    res.statusCode = 404;
    const next = vi.fn();

    requestLogger(req, res, next);
    res.emit('finish');

    const loggedLine = fs.appendFile.mock.calls[0][1];
    expect(loggedLine).toContain('/api/test%7Cpipe');
    expect(loggedLine).toContain('**404**');
    expect(loggedLine).toContain('10.0.0.5');
  });

  it('mencatat error jika fs.appendFile gagal menulis log', () => {
    fs.appendFile.mockImplementationOnce((path, data, cb) => {
      if (cb) cb(new Error('Disk penuh'));
    });

    const req = {
      method: 'GET',
      originalUrl: '/api/status',
      headers: {},
      socket: { remoteAddress: '::1' }
    };
    const res = new EventEmitter();
    res.statusCode = 302;
    const next = vi.fn();

    requestLogger(req, res, next);
    res.emit('finish');

    expect(console.error).toHaveBeenCalledWith('[LOGGER WRITE ERROR]:', 'Disk penuh');
  });
});
