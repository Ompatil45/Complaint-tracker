import type { RequestHandler } from 'express';
import * as complaints from './service.js';

export const summary: RequestHandler = async (_req, res) => {
  res.json(await complaints.summary(res.locals.user));
};

export const list: RequestHandler = async (_req, res) => {
  res.json(await complaints.list(res.locals.user, res.locals.validated.query));
};

export const community: RequestHandler = async (_req, res) => {
  res.json(await complaints.community(res.locals.user, res.locals.validated.query));
};

export const detail: RequestHandler = async (_req, res) => {
  res.json(await complaints.detail(res.locals.user, res.locals.validated.params.id));
};

export const create: RequestHandler = async (_req, res) => {
  res.status(201).json(await complaints.create(res.locals.user, res.locals.validated.body));
};

export const setPriority: RequestHandler = async (_req, res) => {
  res.json(await complaints.setPriority(res.locals.validated.params.id, res.locals.validated.body));
};

export const setStatus: RequestHandler = async (_req, res) => {
  res.json(await complaints.setStatus(res.locals.user, res.locals.validated.params.id, res.locals.validated.body));
};
