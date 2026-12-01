/**
 * Signe l'identité de l'utilisateur connecté, pour que GOR puisse la vérifier.
 *
 * Le secret partagé ne quitte jamais l'org : il vit dans un paramètre
 * personnalisé protégé, Apex le lit, et seule la signature part dans l'iframe.
 * GOR recalcule la même signature de son côté avec le même secret.
 *
 * Le jeton vaut cinq minutes. Il sert une fois, à l'ouverture du volet :
 * GOR l'échange aussitôt contre sa propre session.
 */
public with sharing class GorSession {
  /** Durée de validité du jeton, en secondes. */
  private static final Integer TTL = 300;

  @AuraEnabled(cacheable=false)
  public static String mintToken() {
    String secret = readSecret();

    Map<String, Object> claims = new Map<String, Object>{
      'user' => UserInfo.getUserId(),
      'org' => UserInfo.getOrganizationId(),
      'exp' => DateTime.now().addSeconds(TTL).getTime() / 1000
    };

    // On signe la chaîne base64url, pas le JSON : les deux côtés signent
    // ainsi exactement les mêmes octets, quelles que soient les différences
    // de sérialisation entre Apex et JavaScript.
    String payload = base64url(Blob.valueOf(JSON.serialize(claims)));
    Blob mac = Crypto.generateMac(
      'HMacSHA256',
      Blob.valueOf(payload),
      Blob.valueOf(secret)
    );

    return payload + '.' + base64url(mac);
  }

  private static String readSecret() {
    GOR_Config__c config = GOR_Config__c.getOrgDefaults();
    String secret = config == null ? null : config.Shared_Secret__c;

    if (String.isBlank(secret)) {
      // Mieux vaut un échec net qu'un jeton signé avec une chaîne vide, que
      // n'importe qui pourrait reproduire.
      throw new AuraHandledException(
        'Secret GOR absent : renseignez GOR_Config__c.Shared_Secret__c.'
      );
    }
    return secret;
  }

  private static String base64url(Blob value) {
    return EncodingUtil.base64Encode(value)
      .replace('+', '-')
      .replace('/', '_')
      .replace('=', '');
  }
}
