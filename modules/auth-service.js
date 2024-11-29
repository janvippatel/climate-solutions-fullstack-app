const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
require('dotenv').config();
let Schema = mongoose.Schema;

let userSchema = new Schema({
  userName: { type: String, unique: true, required: true },
  password: { type: String, required: true },
  email: { type: String, required: true },
  loginHistory: [{
      dateTime: { type: Date, required: true },
      userAgent: { type: String, required: true }
  }]
});

mongoose.connect('mongodb+srv://jppatel48:beux7EcjCNgHkWgF@cluster0.7jtwe.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0')
let User; 

function initialize() {
  return new Promise((resolve, reject) => {
      let db = mongoose.createConnection(process.env.MONGODB);
      db.on('error', (err) => {
          reject(err); // Reject the promise with the error
      });
      db.once('open', () => {
          User = db.model('users', userSchema); // Initialize the User model
          resolve();
      });
  });
}


function registerUser(userData) {
  return new Promise((resolve, reject) => {
      // Hash the user's password

      if (userData.password !== userData.password2) {
        reject("Passwords do not match");
        return;
    }
      bcrypt.hash(userData.password, 10) // Use 10 rounds for salting
          .then(hash => {
              // Replace the plain password with the hashed password
              userData.password = hash;

              // Save userData to the database
            //   db.collection('users').insertOne(userData)
            //       .then(() => resolve("User registered successfully"))
            //       .catch(err => reject("Error saving user to the database: " + err));
            const newUser = new User(userData);
                newUser.save()
                    .then(() => resolve("User registered successfully"))
                    .catch(err => {
                        reject("There was an error saving the user: " + err);
                    });
          })
          .catch(err => {
              // Handle hashing errors
              reject("There was an error encrypting the password: " + err);
          });
  });
}





// function checkUser(userData) {
//     return new Promise((resolve, reject) => {
//       // Use the mongoose model 'User' to find the user by username
//       User.findOne({ userName: userData.userName })
//         .then(user => {
//           if (!user) {
//             // User does not exist
//             reject("User not found: " + userData.userName);
//           } else {
//             // Compare the entered password with the hashed password
//             bcrypt.compare(userData.password, user.password)
//               .then(result => {
//                 if (result) {
//                   // Password matches
//                   resolve(user); // Resolve with user data
//                 } else {
//                   // Password does not match
//                   reject("Incorrect password for user: " + userData.userName);
//                 }
//               })
//               .catch(err => {
//                 // Handle bcrypt.compare errors
//                 reject("Error comparing passwords: " + err);
//               });
//           }
//         })
//         .catch(err => reject("Error finding user in the database: " + err));
//     });
//   }
  

function checkUser(userData) {
    return new Promise((resolve, reject) => {
      // Use the mongoose model 'User' to find the user by username
      User.findOne({ userName: userData.userName })
        .then(user => {
          if (!user) {
            // User does not exist
            reject("User not found: " + userData.userName);
          } else {
            // Compare the entered password with the hashed password
            bcrypt.compare(userData.password, user.password)
              .then(result => {
                if (result) {
                  // Password matches, proceed with login history tracking
                  // Push the new login entry to the user's loginHistory array
                  const newLoginHistory = {
                    dateTime: new Date(), // Current date and time
                    userAgent: userData.userAgent // User agent from the request
                  };
  
                  // Push new login history to the user's loginHistory array
                  user.loginHistory.push(newLoginHistory);
  
                  // Save the updated user document with the new login history
                  user.save()
                    .then(() => {
                      // Return the user data along with login history
                      resolve({
                        userName: user.userName,
                        email: user.email,
                        loginHistory: user.loginHistory,
                    });
                    })
                    .catch(err => {
                      reject("Error saving user login history: " + err);
                    });
                } else {
                  // Password does not match
                  reject("Incorrect password for user: " + userData.userName);
                }
              })
              .catch(err => {
                // Handle bcrypt.compare errors
                reject("Error comparing passwords: " + err);
              });
          }
        })
        .catch(err => reject("Error finding user in the database: " + err));
    });
  }
  





module.exports = {
  initialize,
  registerUser,
  checkUser,
  User
};



