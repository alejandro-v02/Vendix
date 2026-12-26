import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { Access } from '../access/access.service';
import { SessionStore } from './session.store';
import { Workspace } from './workspace';

const biz = (id: string, role = 'OWNER') => ({ id, name: `Negocio ${id}`, slug: id, currency: 'COP', timezone: 'America/Bogota', role });

describe('Workspace', () => {
  let workspace: Workspace;
  let backend: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    workspace = TestBed.inject(Workspace);
    backend = TestBed.inject(HttpTestingController);
  });

  const flushList = async (promise: Promise<unknown>, list: unknown[]) => {
    await Promise.resolve();
    backend.expectOne('/api/businesses').flush(list);
    return promise;
  };
  const flushCurrent = async (id: string, role: string) => {
    await new Promise((r) => setTimeout(r));
    backend.expectOne('/api/businesses/current').flush({ ...biz(id, role), permissions: [] });
  };

  it('sin negocios pide crear el primero', async () => {
    expect(await flushList(workspace.load(), [])).toBe('create');
  });

  it('con varios y ninguno elegido pide escoger', async () => {
    expect(await flushList(workspace.load(), [biz('a'), biz('b')])).toBe('choose');
  });

  it('con uno solo lo elige y toma el rol de la API', async () => {
    const promise = workspace.load();
    await flushList(Promise.resolve(), [biz('a', 'MANAGER')]);
    await flushCurrent('a', 'MANAGER');
    expect(await promise).toBe('ready');
    expect(TestBed.inject(SessionStore).businessId()).toBe('a');
    expect(TestBed.inject(Access).role()).toBe('MANAGER');
    expect(workspace.current()?.id).toBe('a');
  });

  it('con varios usa el último negocio guardado', async () => {
    TestBed.inject(SessionStore).selectBusiness('b');
    const promise = workspace.load();
    await flushList(Promise.resolve(), [biz('a'), biz('b', 'EMPLOYEE')]);
    await flushCurrent('b', 'EMPLOYEE');
    expect(await promise).toBe('ready');
    expect(TestBed.inject(Access).role()).toBe('EMPLOYEE');
  });

  it('si el negocio ya no es accesible se olvida la selección', async () => {
    const promise = workspace.select('zzz');
    await new Promise((r) => setTimeout(r));
    backend.expectOne('/api/businesses/current').flush({ message: 'x' }, { status: 404, statusText: 'x' });
    await expect(promise).rejects.toBeTruthy();
    expect(TestBed.inject(SessionStore).businessId()).toBeNull();
  });

  it('crear un negocio lo deja activo', async () => {
    const promise = workspace.create('Tienda');
    await Promise.resolve();
    const req = backend.expectOne('/api/businesses');
    expect(req.request.body).toEqual({ name: 'Tienda' });
    req.flush(biz('n1'));
    await flushCurrent('n1', 'OWNER');
    await promise;
    expect(workspace.current()?.id).toBe('n1');
    expect(workspace.businesses()).toHaveLength(1);
  });

  it('reset deja todo vacío', () => {
    workspace.reset();
    expect(workspace.current()).toBeNull();
    expect(workspace.businesses()).toEqual([]);
  });
});
