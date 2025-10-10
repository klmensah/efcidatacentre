
const functions = require("firebase-functions");
const admin = require("firebase-admin");

admin.initializeApp();

/**
 * Listens for new user document creations in Firestore.
 * If the new user's email matches the admin email, it sets the 'admin' custom claim.
 */
exports.onUserCreate = functions.firestore
  .document("users/{userId}")
  .onCreate(async (snap, context) => {
    const { userId } = context.params;
    const newUser = snap.data();

    // Check if the new user has the admin role assigned upon creation
    if (newUser.role === "admin") {
      functions.logger.log(`New admin user created: ${userId}. Setting custom claim.`);
      try {
        await admin.auth().setCustomUserClaims(userId, { role: "admin" });
        functions.logger.log(
          `Successfully set custom claim 'role: admin' for new user ${userId}.`
        );
      } catch (error) {
        functions.logger.error(
          `Failed to set custom claim for new user ${userId}:`,
          error
        );
      }
    }
    return null;
  });


/**
 * Listens for updates on any user document in Firestore.
 * If the 'role' field is changed, it updates the user's custom auth claims to match.
 */
exports.onUserRoleChange = functions.firestore
  .document("users/{userId}")
  .onUpdate(async (change, context) => {
    const { userId } = context.params;
    const newData = change.after.data();
    const oldData = change.before.data();

    // If the role hasn't changed, do nothing.
    if (newData.role === oldData.role) {
      return null;
    }

    const newRole = newData.role;
    functions.logger.log(
      `Role for user ${userId} changed from '${oldData.role}' to '${newRole}'.`
    );

    try {
      // Set the custom claim on the user's authentication token.
      const claims = newRole ? { role: newRole } : {};
      await admin.auth().setCustomUserClaims(userId, claims);
      functions.logger.log(
        `Successfully set custom claims for user ${userId}. New role: ${newRole || 'none'}`
      );
    } catch (error) {
      functions.logger.error(
        `Failed to set custom claim for user ${userId}:`,
        error
      );
    }
    return null;
  });
