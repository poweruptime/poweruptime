/* eslint-disable @typescript-eslint/no-empty-object-type */
import {type Request, type Response, Router} from 'express';

import {sanitize} from './sanitize';

const sanititzeRouter = Router();

sanititzeRouter.post('/html', async (req: Request<{}, {}, {html?: string}, {}>, res: Response) => {
  const {html} = req.body;
  if (!html) return void res.status(400).send('Missing html');

  res.status(200);
  res.setHeader('Content-Type', 'application/json');

  return void res.json({
    html: sanitize(html),
  });
});

export default sanititzeRouter;
