import dotenv from 'dotenv'
import cors from 'cors'
import express, { Request, Response, NextFunction} from 'express'
import {router as usersRouter} from './routes/users'

dotenv.config()

const app = express()
const port = process.env.SERVER_PORT 

app.use(express.json())
app.use(cors())
app.get('/api/v1', (req: Request, res: Response) => {
  res.status(200).send({ msg: 'Raiz do Projecto'})
})

app.use('/api/v1/users', usersRouter)

app.use((req: Request, res: Response, next: NextFunction) => {
  const err = new Error('Rota não encontrada') as any
  err.status = 404
  next(err)
})

app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  res.status(err.status || 500).json({ msg: err.message})
})

app.listen(port, () => {
  console.log('Servidor ligado')
})

