const functions = require("firebase-functions");
const admin = require("firebase-admin");

admin.initializeApp();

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
      functions.logger.log(`No role change for user ${userId}.`);
      return null;
    }

    const newRole = newData.role;
    functions.logger.log(
      `Role for user ${userId} changed from '${oldData.role}' to '${newRole}'.`
    );

    try {
      // Set the custom claim on the user's authentication token.
      await admin.auth().setCustomUserClaims(userId, { role: newRole });
      functions.logger.log(
        `Successfully set custom claim 'role: ${newRole}' for user ${userId}.`
      );
      return null;
    } catch (error) {
      functions.logger.error(
        `Failed to set custom claim for user ${userId}:`,
        error
      );
      return null;
    }
  });
