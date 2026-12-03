const express = require('express')
const bcrypt = require('bcrypt')
const path = require('path')
const {open} = require('sqlite')
const sqlite3 = require('sqlite3')

const app = express()
app.use(express.json())

const dbPath = path.join(__dirname, 'userData.db')
let db = null

const initializeDbServer = async () => {
  try {
    db = await open({
      filename: dbPath,
      driver: sqlite3.Database,
    })
    app.listen(3000, () => {
      console.log('Server is Running at http://localhost:3000')
    })
  } catch (e) {
    console.log(`DB Server Error ${e.message}`)
    process.exit(1)
  }
}
initializeDbServer()

// API 1

app.post('/register', async (request, response) => {
  const userDetails = request.body
  const {username, name, password, gender, location} = userDetails

  const selectUserQuery = `
  SELECT * FROM user WHERE username = '${username}'
  `
  const dbUser = await db.get(selectUserQuery)

  if (dbUser === undefined) {
    if (password.length < 5) {
      response.status(400)
      response.send('Password is too short')
    } else {
      const hashedPassword = await bcrypt.hash(password, 10)
      const insertUserDetails = `
    INSERT INTO user (username,name,password,gender,location)
    VALUES ('${username}','${name}','${hashedPassword}','${gender}','${location}')
    `
      await db.run(insertUserDetails)
      response.status(200)
      response.send('User created successfully')
    }
  } else {
    response.status(400)
    response.send('User already exists')
  }
})

//API 2

app.post('/login', async (request, response) => {
  const userDetails = request.body
  const {username, password} = userDetails

  const userQuery = `
SELECT * FROM user WHERE username = '${username}'
`
  const dbUser = await db.get(userQuery)

  if (dbUser === undefined) {
    response.status(400)
    response.send('Invalid user')
  } else {
    const isPasswordMatched = await bcrypt.compare(password, dbUser.password)
    if (isPasswordMatched === false) {
      response.status(400)
      response.send('Invalid password')
    } else {
      response.status(200)
      response.send('Login success!')
    }
  }
})

//API 3

app.put('/change-password', async (request, response) => {
  const passwordDetails = request.body
  const {username, oldPassword, newPassword} = passwordDetails

  const selectQuery = `
  SELECT * FROM user WHERE username = '${username}'
  `
  const dbUser = await db.get(selectQuery)

  const isComparePassword = await bcrypt.compare(oldPassword, dbUser.password)

  if (isComparePassword === false) {
    response.status(400)
    response.send('Invalid current password')
  } else {
    if (newPassword.length < 5) {
      response.status(400)
      response.send('Password is too short')
    } else {
      const hashedPassword = await bcrypt.hash(newPassword, 10)
      const updateQuery = `
      UPDATE user
      SET password = '${hashedPassword}'
      WHERE username = '${username}'
      `
      await db.run(updateQuery)
      response.status(200)
      response.send('Password updated')
    }
  }
})
module.exports = app
