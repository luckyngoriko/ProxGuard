FROM node:20-alpine
WORKDIR /app
COPY src /app/src
RUN printf '{ "name":"proxguard-web-ui","version":"1.0.0","private":true,"scripts":{"start":"node src/server.js"} }\n' > package.json
RUN npm install --silent
EXPOSE 8088
CMD ["npm","run","start"]
