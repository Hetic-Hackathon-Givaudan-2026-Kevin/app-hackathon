@IsTest
private class GorSessionTest {
  @IsTest
  static void mintsAVerifiableToken() {
    GOR_Config__c config = GOR_Config__c.getOrgDefaults();
    config.Shared_Secret__c = 'secret-de-test-au-moins-32-caracteres';
    upsert config;

    Test.startTest();
    String token = GorSession.mintToken();
    Test.stopTest();

    List<String> parts = token.split('\\.');
    System.assertEquals(2, parts.size(), 'Le jeton a deux segments.');

    String json = EncodingUtil.base64Decode(
        parts[0].replace('-', '+').replace('_', '/') + '=='
      )
      .toString();
    Map<String, Object> claims = (Map<String, Object>) JSON.deserializeUntyped(json);

    System.assertEquals(UserInfo.getUserId(), (String) claims.get('user'));
    System.assertEquals(UserInfo.getOrganizationId(), (String) claims.get('org'));
    System.assert(
      (Long) claims.get('exp') > DateTime.now().getTime() / 1000,
      'Le jeton n_est pas deja expire.'
    );
  }

  @IsTest
  static void refusesWithoutSecret() {
    Boolean refused = false;
    try {
      GorSession.mintToken();
    } catch (Exception e) {
      refused = true;
    }
    System.assert(refused, 'Sans secret, aucun jeton n_est emis.');
  }
}
