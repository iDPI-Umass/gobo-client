import { randomBytes } from "node:crypto";
import { Ensemble } from "ensemble";
import getGOBOClient from "../src/index.js";

const secretsManager = new Ensemble.SecretsManager();

const encodeBytes = function ( bytes, encoding ) {
  if ( bytes.length === 0 ) {
    return "";
  }

  if ( encoding === "base36" ) {
    let leadingZeros = "";
    for ( const byte of bytes ) {
      if ( byte === 0 ) {
        leadingZeros += "0";
      } else {
        break;
      }
    }
    const value = BigInt( `0x${ bytes.toString( "hex" ) }` );
    return value === 0n ? leadingZeros : `${ leadingZeros }${ value.toString( 36 ) }`;
  }

  return bytes.toString( encoding );
};

const random = async function ( config = {} ) {
  const { length = 16, encoding = "base36" } = config;
  return encodeBytes( randomBytes( length ), encoding );
};

const getFlag = function ( name, config ) {
  const value = config.args[ name ];
  if ( value == null ) {
    throw new Error( `command flag "${ name }" is not set.` );
  }
  return value;
};

const getToken = async function () {
  const response = await fetch(
    "https://auth.gobo.social/oauth/token", {
    method: "POST",
    headers: {
      "content-type": "application/json"
    },
    body: JSON.stringify({
      grant_type: "password",
      username: await secretsManager.getSecret( "gobo-client-login-test/email" ),
      password: await secretsManager.getSecret( "gobo-client-login-test/password" ),
      audience: "https://gobo.social/api",
      scope: "admin general",
      client_id: await secretsManager.getSecret( "gobo-client-login-test/client-id" ),
      client_secret: await secretsManager.getSecret( "gobo-client-login-test/client-secret" )
    })
  });

  const { access_token } = await response.json();
  return access_token;
};

const getGOBO = async function ( config ) {
  if ( config.gobo == null ) {
    throw new Error( "There is no GOBO config specified for this environment" );
  }

  const token = await getToken();

  return await getGOBOClient({ ...config.gobo, token, fetch });
};

export {
  getFlag,
  getGOBO,
  random
};
