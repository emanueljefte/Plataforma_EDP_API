import { prisma } from "../config/db";
import bcrypt from "bcrypt";
import { Request, Response } from "express";
import jwt from "jsonwebtoken";

const rolePermissions = {
  User: ["create", "read", "update", "delete"],
  Admin: ["create", "read", "update", "delete"],
};

export const register = async (req: Request, res: Response) => {
  try {
    const { name, user_name, email, password, user_role, level } = req.body;

    if (!name || !user_name || !email || !password || !user_role || !level)
      return res.status(409).json({ msg: "Informações insuficientes" });

    if (user_role !== "Admin" && user_role !== "User")
      return res.status(409).json({ msg: "Tipo de Usuário desconhecido" });
    
    const checkEmail = await prisma.users.findUnique({
      where: { email },
    });
    if (checkEmail) return res.status(409).json({ msg: "Email já em uso" });
    const hashPassword = await bcrypt.hash(password, 10);
    const result = await prisma.users.create({
      data: {
        name,
        user_name,
        email,
        password: hashPassword,
        user_role,
        image: "",
        level,
        bio: ""
      },
    });
    return res.status(201).json({ msg: "Usuário criado com sucesso" });
  } catch (error) {
    return res.status(500).json({ msg: "Erro no servidor", error });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password)
      return res.status(409).json({ msg: "Informações insuficientes" });
    const check = await prisma.users.findUnique({
      where: { email },
    });
    if (!check) return res.status(401).json({ msg: "Usuário não cadastrado" });
    const response = await bcrypt.compare(password, check.password);
    if (!response)
      return res.status(401).json({ msg: "Falha na autenticação" });
    const permissions = rolePermissions[check.user_role] || [];
    const secret = process.env.JWT_SECRET;
    
    if (!secret) {
      throw new Error("JWT_SECRET não está definido nas variáveis de ambiente");
    }

    console.log("Payload:", {
  sub: check.id,
  role: check.user_role,
  permissions
})
    const token = jwt.sign({
      sub: check.id,
      role: check.user_role,
      permissions
    }, secret, {expiresIn: "1h"})
    
if (!token) {
  console.log('token');
  
}

    return res.status(200).json({
      msg: "Usuário autenticado com sucesso",
      token,
      data: {
        id: check.id,
        name: check.name,
        user_name: check.user_name,
        bio: check.bio,
        email: check.email,
        image: check.image,
        level: check.level,
        point: check.point,
        user_role: check.user_role,
      },
    });
  } catch (error) {
    res.status(500).json({ msg: "Erro no Servidor", error });
  }
};

export const getUsers = async (req: Request, res: Response) => {
  try {
    const data = await prisma.users.findMany();
    const newData = data.map((d) => {
      const { password, ...rest } = d;
      return rest;
    });
    res.status(200).json(newData);
  } catch (error) {
    res.status(500).json({ msg: "Erro no servidor" });
  }
};

export const getUserByID = async (req: Request, res: Response) => {
  const { id } = req.params;

  try {
    const data = await prisma.users.findUnique({ where: { id } });

    if (!data) {
      return res.status(404).json({ msg: "ID não encontrado" });
    }

    const { password, ...rest } = data;
    res.status(200).json(rest);
  } catch (error) {
    res.status(500).json({ msg: "Erro no servidor" });
  }
};
export const getUserByEmail = async (req: Request, res: Response) => {
  const { email } = req.params;

  try {
    const data = await prisma.users.findUnique({ where: { email } });

    if (!data) {
      return res.status(404).json({ msg: "Email não encontrado" });
    }

    const { password, ...rest } = data;
    res.status(200).json(rest);
  } catch (error) {
    res.status(500).json({ msg: "Erro no servidor" });
  }
};

export const putUser = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, user_name, email, image, level, bio, user_role } = req.body;
    const { sub, role} = req.user!
    
    if (sub !== id) {
      return res
        .status(403)
        .json({ msg: "Você não tem permissão para modificar este perfil" });
    }
    if (!name || !user_name || !email || !level ) {
      return res.status(409).json({ msg: "Informações insuficientes" });
    }
    if (user_role !== role)
      return res.status(409).json({ msg: "Sem Permissão para a mudança de papel" });

    // const checkEmail = await prisma.users.findUnique({
    //   where: { email },
    // });
    // if (checkEmail && checkEmail.id !== id) {
    //   return res.status(409).json({ msg: "Email já em uso" });
    // }
    const result = await prisma.users.update({
      where: { id },
      data: { name, user_name, image: image ? image : "", level, bio: bio ? bio : "" },
    });
    const { password, ...rest } = result;
    res.status(200).json({ msg: "Actualizado com sucesso", rest });
  } catch (error) {
    res.status(500).json({ msg: "Erro no servidor", error });
  }
};

export const putUserPassword = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { oldPassword, password } = req.body;
    console.log(req.body);
    

    const { sub} = req.user!
    if (sub !== id) {
      return res
        .status(403)
        .json({ msg: "Você não tem permissão para modificar este perfil" });
    }
    if (!password || !oldPassword) {
      return res.status(409).json({ msg: "Informações insuficientes" });
    }

    const user = await prisma.users.findUnique({
      where: {id}
    })

    const responseOldPassword = await bcrypt.compare(oldPassword, user!.password)
    if (!responseOldPassword) {
      return res.status(409).json({msg: "Senha Actual não conscide"})
    }
    if (oldPassword === password) {
      return res.status(409).json({msg: "Introduza uma Senha diferente da actual"})
    }

    const hashPassword = await bcrypt.hash(password, 10);
    const result = await prisma.users.update({
      where: { id },
      data: { password: hashPassword },
    });
    res.status(200).json({ msg: "Palavra Passe Actualizado com sucesso" });
  } catch (error) {
    res.status(500).json({ msg: "Erro no servidor" });
  }
};

export const deleteUser = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const { sub} = req.user!
    if (sub !== id) {
      return res
        .status(403)
        .json({ msg: "Você não tem permissão para deletar este perfil" });
    }
    const result = await prisma.users.delete({
      where: { id },
    });
    res.status(200).json({ msg: "Usuário Eliminado com sucesso", result });
  } catch (error) {
    res.status(500).json({ msg: "Erro no servidor" });
  }
};
