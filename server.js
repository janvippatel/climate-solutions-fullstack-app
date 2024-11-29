// /********************************************************************************
// * BTI325 – Assignment 05
// *
// * I declare that this assignment is my own work in accordance with Seneca's
// * Academic Integrity Policy:
// *
// * https://www.senecapolytechnic.ca/about/policies/academic-integrity-policy.html
// *
// * Name: Janvi Parimal Patel   Student ID: 151727229  Date: 15th November 2024
// * Published URL: https://as5-ivory.vercel.app/
// *******************************************************************************/






require('pg');

const express = require('express');
const Sequelize = require('sequelize');
//
const authData = require('./modules/auth-service');
const clientSessions = require('client-sessions'); // Require client-sessions



// // set up sequelize to point to our postgres database
let sequelize = new Sequelize('neondb', 'neondb_owner', 'XVK1piD5wWSI', {
  host: 'ep-divine-cherry-a5hbhbw0-pooler.us-east-2.aws.neon.tech',
  dialect: 'postgres',
  port: 5432,
  dialectOptions: {
    ssl: { rejectUnauthorized: false },
  },
  define:{
    timestamps: false
  }
});

sequelize
  .authenticate()
  .then(() => {
    console.log('Connection has been established successfully.');
  })
  .catch((err) => {
    console.log('Unable to connect to the database:', err);
  });


  authData.initialize()
  .then(() => console.log('Auth Service Initialized'))
  .catch((err) => console.log(`Error initializing auth service: ${err}`));

const path = require('path'); // to help with file paths
const projectData = require("./modules/projects"); // Make sure this points to the correct module
const { deleteProject, getProjectById, getAllSectors, editProject } = require('./modules/projects');
//const projects = require('./models/projects');
//const router = express.Router();

const app = express(); 
const HTTP_PORT = process.env.PORT || 8080; 

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Serve static files from the 'public' folder
app.use(express.static(path.join(__dirname, 'public')));

// Middleware to parse URL-encoded data (form submissions)
app.use(express.urlencoded({ extended: true }));

///
app.use(clientSessions({
  cookieName: 'session', // Name of the cookie
  secret: 'your-secret-key-here', // Secret key to sign the session
  duration: 24 * 60 * 60 * 1000, // Duration of the session (24 hours in milliseconds)
  activeDuration: 1000 * 60 * 5, // Session will refresh every 5 minutes of activity
  // httpOnly: true, // Cookie is accessible only by the server
  // secure: false, // Set to true if using https
  // ephemeral: true, // The cookie will be deleted after the browser is closed
}));

app.use((req, res, next) => {
  res.locals.session = req.session; // Make session available to views
  next();
});


function ensureLogin(req, res, next) {
  if (!req.session.user) {
    res.redirect('/login');
  } else {
    next();
  }
}


// Initialize the project data
// projectData.initialize();

// // Start the server
// app.listen(HTTP_PORT, () => {
//     console.log(`Server is running on http://localhost:${HTTP_PORT}`);
// });

// Initialize the project data
// Initialize project data and auth data
projectData.initialize() // Initialize project data
    .then(authData.initialize)  // Initialize the auth data (auth service)
    .then(function() {
        app.listen(HTTP_PORT, function() {
            console.log(`Server is running on http://localhost:${HTTP_PORT}`);
        });
    })
    .catch(function(err) {
        console.log(`Unable to start server: ${err}`);
    });


// Serve home page
app.get('/', (req, res) => {
    res.render('home');
});

// Serve about page
app.get('/about', (req, res) => {
    res.render('about');
});

// Get all projects or filter by sector if 'sector' query parameter is present
app.get('/solutions/projects', (req, res) => {
    const sector = req.query.sector;

    if (sector) {
        // Filter projects by sector
        projectData.getProjectsBySector(sector)
            .then(projects => {
                if (projects.length > 0) {
                    // Render the projects.ejs view with the filtered projects data
                    res.render('projects', { projects: projects, sector: sector });
                } else {
                    // Render 404 with a message when no projects are found for the specified sector
                    res.status(404).render('404', { message: `No projects found for sector: ${sector}` });
                }
            })
            .catch(error => {
                res.status(404).render('404', { message: `Error fetching projects for sector: ${sector}.` });
            });
    } else {
        // Return all projects
        projectData.getAllProjects()
            .then(projects => {
                res.render('projects', { projects: projects, sector: null });
            })
            .catch(error => {
                res.status(500).send(`Error fetching all projects: ${error}`);
            });
    }
});

// Get a specific project by ID
app.get('/solutions/projects/:id', (req, res) => {
    const projectId = req.params.id;
    
    projectData.getProjectById(projectId)
        .then(project => {
            if (project) {
                // Render the project.ejs view with the specific project data
                res.render('project', { project: project });
            } else {
                // Render 404 with a message when the project ID is not found
                res.status(404).render('404', { message: `unable to find requested project` });
            }
        })
        .catch(error => {
            res.status(404).render('404', { message: `unable to find requested project` });
        });
});

// GET route to display the Add Project form
app.get('/solutions/addProject',  ensureLogin,(req, res) => {
    // Fetch all sectors to display in the dropdown
    projectData.getAllSectors()
        .then(sectors => {
            res.render('addProject', { sectors: sectors });
        })
        .catch(err => {
            res.status(500).render('500', { message: `Unable to load sectors: ${err}` });
        });
});

//new route to handle the GET request to delete a project:
app.get('/solutions/deleteProject/:id', (req, res) => {
    const projectId = req.params.id;
  
    deleteProject(projectId)
      .then(() => {
        res.redirect('/solutions/projects');
      })
      .catch(err => {
        res.render("500", { message: `I'm sorry, but we have encountered the following error: ${err}` });
      });
  });
  

// POST route to handle the form submission for adding a project
app.post('/solutions/addProject', ensureLogin, (req, res) => {
    const projectDataFromForm = req.body; // Get the form data
    
    // Add the new project to the database
    projectData.addProject(projectDataFromForm)
        .then(() => {
            res.redirect('/solutions/projects'); // Redirect to the projects list page after successful submission
        })
        .catch(err => {
            res.status(500).render('500', { message: `Unable to add project: ${err}` });
        });
});


// Route to render the Add Project form
app.get('/solutions/addProject', async (req, res) => {
  try {
    const sectors = await projects.getAllSectors();
    res.render('addProject', { sectors });
  } catch (err) {
    res.render('500', { message: `I'm sorry, but we have encountered the following error: ${err} `});
  }
});

app.get('/solutions/editProject/:id',  ensureLogin,async (req, res) => {
    try {
      const projectId = req.params.id;
      
      // Fetch project by ID and all sectors
      const projectData = await getProjectById(projectId);
      const sectorData = await getAllSectors();
  
      // Render the editProject view with project and sectors data
      res.render('editProject', { sectors: sectorData, project: projectData });
    } catch (err) {
      // If there is an error fetching the project or sectors, render the 404 page
      res.status(404).render('404', { message: err.message });
    }
});

// Route for POST request to handle form submission and update the project
app.post('/solutions/editProject',  ensureLogin,async (req, res) => {
    try {
      const projectData = req.body; // Contains form data
      const projectId = req.body.id; // Project ID from the hidden field in the form
  
      // Call editProject function to update the project
      await editProject(projectId, projectData);
  
      // Redirect to the projects page after successful update
      res.redirect('/solutions/projects');
    } catch (err) {
      // If there's an error, render the 500 page
      res.render('500', { message: `I'm sorry, but we have encountered the following error: ${err.message}` });
    }
});

// Route to delete a project
app.get('/solutions/deleteProject/:id',  ensureLogin,async (req, res) => {
  const projectId = req.params.id; // Get the project ID from the URL parameter
  //console.log("Delete request received for project ID:", projectId);
    try {
      
  
      // Call the deleteProject function to remove the project from the database
      await projectData.deleteProject(projectId);
  
      // After successfully deleting, redirect to the projects list page
      res.redirect('/solutions/projects');
    } catch (err) {
      console.error(`Error deleting project: ${err.message}`);
      // If there was an error, render the 500 page with the error message
      res.render('500', { message: `I'm sorry, but we have encountered the following error: ${err.message}` });
    }
  });


 


 

  // GET /login - Renders the login view
  // app.get('/login', ensureLogin, (req, res) => {
  //     res.render('login', { errorMessage: '', userName: '' });
  // });
  app.get('/login',  (req, res) => {
    res.render('login', { errorMessage: '', userName: '' });
});
  
  // GET /register - Renders the register view
  app.get('/register',  (req, res) => {
      res.render('register', { errorMessage: '', successMessage: '', userName: '' });
  });
  
  // POST /register - Handles user registration
  app.post('/register', (req, res) => {
      const userData = req.body; // Data from the registration form
      
      // Register the user
      authData.registerUser(userData)
          .then(() => {
              res.render('register', { errorMessage: '', successMessage: 'User created', userName: '' });
          })
          .catch(err => {
              res.render('register', { errorMessage: err, successMessage: '', userName: req.body.userName });
          });
  });
  
  // POST /login - Handles user login
  app.post('/login',  (req, res) => {
      req.body.userAgent = req.get('User-Agent'); // Set the User-Agent header
  
      // Check the user credentials
      authData.checkUser(req.body)
          .then(user => {
              // Add user data to session
              req.session.user = {
                  userName: user.userName,
                  email: user.email,
                  loginHistory: user.loginHistory
              };
              res.redirect('/solutions/projects');
          })
          .catch(err => {
              res.render('login', { errorMessage: err, userName: req.body.userName });
          });
  });
  
  // GET /logout - Clears the session and redirects to home
  app.get('/logout', ensureLogin, (req, res) => {
      req.session.reset(); // Reset the session
      res.redirect('/'); // Redirect to home
  });
//   app.get('/logout',  (req, res) => {
//     req.session.reset(); // Reset the session
//     res.redirect('/'); // Redirect to home
// });
  
  // GET /userHistory - Protected route, renders the userHistory view
  app.get('/userHistory', ensureLogin, (req, res) => {
      res.render('userHistory',{user: req.session.user}); // Assuming no data is needed for this view
  });
  








  
  //module.exports = router;
// Catch-all for undefined routes
app.use((req, res) => {
    res.status(404).render('404', { message: "Sorry, we're unable to find what you're looking for." });
});







