import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import bodyParser from "body-parser";
import logger from "./logger.js";
import morgan from "morgan";
import path from "path";
import { registerUserValidation } from "./utils/validation.utils.js";

const app = express();

app.use(
  morgan("combined", {
    stream: {
      write: (message) => logger.info(message.trim()),
    },
  })
);

//cors
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(",")
  : [];

const corsOptions = {
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error("Not allowed by CORS"));
    }
  },
  credentials: true,
};

app.use(cors(corsOptions));

//std middlewares
app.use(
  express.json({
    limit: "16kb",
  })
);
app.use(
  express.urlencoded({
    extended: true,
    limit: "16kb",
  })
);
app.use(express.static("public"));
app.use(express.static(path.join(process.cwd(), "public")));
app.use(cookieParser());

//routes
import { errorHandler } from "./middlewares/error.middlewares.js";

import healthcheckRouter from "./routes/healthcheck.routes.js";
import userRouter from "./routes/user.routes.js";
import blogRouter from "./routes/blog.routes.js";

import videoRouter from "./routes/video.routes.js";

import likeRouter from "./routes/likes.routes.js";
import commentRouter from "./routes/comment.routes.js";
import playlistRouter from "./routes/playlist.routes.js";
import subRouter from "./routes/sub.routes.js";

app.use("/api/v1", healthcheckRouter);
app.use("/api/v1/user", userRouter);
app.use("/api/v1/blog", blogRouter);

app.use("/api/v1/videos", videoRouter);
app.use("/api/v1/likes", likeRouter);
app.use("/api/v1/comments", commentRouter);
app.use("/api/v1/playlists", playlistRouter);
app.use("/api/v1/sub", subRouter);

app.use(errorHandler);
export { app };
