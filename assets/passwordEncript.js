import argon2 from 'argon2'

export const hashPassword = async (password) => {
    return await argon2.hash(password)
}   

export const verifyPassword = async (password, hashedPassword) => {
    try {
        return await argon2.verify(hashedPassword, password)
    } catch (error) {
        console.log(error)
        return false
    }
}