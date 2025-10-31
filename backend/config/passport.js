const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const FacebookStrategy = require("passport-facebook").Strategy;
const User = require("../models/User");

// Google Strategy
passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: "/api/auth/google/callback",
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        // Kiểm tra xem user đã tồn tại chưa
        let user = await User.findOne({
          $or: [
            { email: profile.emails[0].value },
            { oauthId: profile.id, oauthProvider: "google" },
          ],
        });

        if (user) {
          // Nếu đã có user, cập nhật thông tin OAuth nếu chưa có
          if (!user.isOAuthUser) {
            user.isOAuthUser = true;
            user.oauthProvider = "google";
            user.oauthId = profile.id;
            if (!user.avatar && profile.photos[0]) {
              user.profile = user.profile || {};
              user.profile.avatar = profile.photos[0].value;
            }
            await user.save();
          }
          return done(null, user);
        }

        // Tạo user mới
        user = new User({
          email: profile.emails[0].value,
          fullName: profile.displayName || profile.name.givenName + " " + profile.name.familyName,
          isOAuthUser: true,
          oauthProvider: "google",
          oauthId: profile.id,
          profile: {
            avatar: profile.photos[0] ? profile.photos[0].value : "",
          },
          role: "user",
        });

        await user.save();
        return done(null, user);
      } catch (error) {
        console.error("Google OAuth Error:", error);
        return done(error, null);
      }
    }
  )
);

// Facebook Strategy
passport.use(
  new FacebookStrategy(
    {
      clientID: process.env.FACEBOOK_APP_ID,
      clientSecret: process.env.FACEBOOK_APP_SECRET,
      callbackURL: "/api/auth/facebook/callback",
      profileFields: [
        "id",
        "displayName",
        "name",
        "email",
        "picture.type(large)",
      ],
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        // Facebook có thể không trả về email nếu user không đồng ý
        const email = profile.emails && profile.emails[0] ? profile.emails[0].value : null;

        // Kiểm tra xem user đã tồn tại chưa
        let user = await User.findOne({
          $or: [
            email ? { email } : {},
            { oauthId: profile.id, oauthProvider: "facebook" },
          ].filter(Boolean),
        });

        if (user) {
          // Nếu đã có user, cập nhật thông tin OAuth nếu chưa có
          if (!user.isOAuthUser) {
            user.isOAuthUser = true;
            user.oauthProvider = "facebook";
            user.oauthId = profile.id;
            if (!user.avatar && profile.photos[0]) {
              user.profile = user.profile || {};
              user.profile.avatar = profile.photos[0].value;
            }
            await user.save();
          }
          return done(null, user);
        }

        // Tạo user mới
        user = new User({
          email: email || `facebook_${profile.id}@facebook.com`,
          fullName: profile.displayName || profile.name.givenName + " " + profile.name.familyName,
          isOAuthUser: true,
          oauthProvider: "facebook",
          oauthId: profile.id,
          profile: {
            avatar: profile.photos[0] ? profile.photos[0].value : "",
          },
          role: "user",
        });

        await user.save();
        return done(null, user);
      } catch (error) {
        console.error("Facebook OAuth Error:", error);
        return done(error, null);
      }
    }
  )
);

// Serialize user for session
passport.serializeUser((user, done) => {
  done(null, user._id);
});

// Deserialize user from session
passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (error) {
    done(error, null);
  }
});

module.exports = passport;

