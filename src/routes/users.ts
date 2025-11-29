import express from 'express'
import { authenticate } from '../middlewares/authenticate'
export const router = express.Router()


import {register, login, getUsers, putUser, deleteUser, getUserByID, getUserByEmail, putUserPassword} from '../controllers/usersController'
router.post('/auth/register', register)
router.post('/auth/login', login)
router.get('/', getUsers)
router.get('/:id', authenticate, getUserByID)
router.put('/:id', authenticate, putUser)
router.put('/reset-password/:id', authenticate, putUserPassword)
router.delete('/:id', authenticate, deleteUser)

